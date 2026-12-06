(()=>{var Yc=0,hl=1,Kc=2;var Ai=1,Zc=2,ls=3,ci=0,He=1,cn=2,Ri=0,cs=1,Ci=2,ul=3,dl=4,$c=5;var Pi=100,Jc=101,Qc=102,jc=103,th=104,eh=200,nh=201,ih=202,sh=203,fl=204,pl=205,rh=206,ah=207,oh=208,lh=209,ch=210,hh=211,uh=212,dh=213,fh=214,Hr=0,Vr=1,Wr=2,ts=3,qr=4,Xr=5,Yr=6,Kr=7,ml=0,ph=1,mh=2,Ln=0,gl=1,xl=2,_l=3,$s=4,yl=5,vl=6,Ml=7;var Sl=300,Ii=301,hs=302,xa=303,_a=304,vi=1e3,en=1001,Zr=1002,Fe=1003,gh=1004;var Js=1005;var Qe=1006,ya=1007;var hn=1008;var nn=1009,bl=1010,wl=1011,us=1012,va=1013,Sn=1014,mn=1015,bn=1016,Ma=1017,Sa=1018,Li=1020,Tl=35902,El=35899,Al=1021,Rl=1022,wn=1023,Hn=1026,Kn=1027,ba=1028,wa=1029,hi=1030,Ta=1031;var Ea=1033,Qs=33776,js=33777,tr=33778,er=33779,Aa=35840,Ra=35841,Ca=35842,Pa=35843,Ia=36196,La=37492,Da=37496,Na=37488,Fa=37489,nr=37490,Ua=37491,Oa=37808,Ba=37809,ka=37810,za=37811,Ga=37812,Ha=37813,Va=37814,Wa=37815,qa=37816,Xa=37817,Ya=37818,Ka=37819,Za=37820,$a=37821,Ja=36492,Qa=36494,ja=36495,to=36283,eo=36284,ir=36285,no=36286;var Es=2300,$r=2301,zr=2302,tl=2303,el=2400,nl=2401,il=2402;var xh=3200;var io=0,_h=1,Tn="",be="srgb",As="srgb-linear",Rs="linear",ae="srgb";var Gr=7680;var yh=519,vh=512,Mh=513,Sh=514,Cl=515,bh=516,wh=517,Pl=518,Il=519,Th=35044,so=35048;var Ll="300 es",fn=2e3,es=2001;function qu(s){for(let t=s.length-1;t>=0;--t)if(s[t]>=65535)return!0;return!1}function Xu(s){return ArrayBuffer.isView(s)&&!(s instanceof DataView)}function Cs(s){return document.createElementNS("http://www.w3.org/1999/xhtml",s)}function Eh(){let s=Cs("canvas");return s.style.display="block",s}var vc={},ns=null;function Dl(...s){let t="THREE."+s.shift();ns?ns("log",t,...s):console.log(t,...s)}function Ah(s){let t=s[0];if(typeof t=="string"&&t.startsWith("TSL:")){let e=s[1];e&&e.isStackTrace?s[0]+=" "+e.getLocation():s[1]='Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.'}return s}function Nt(...s){s=Ah(s);let t="THREE."+s.shift();if(ns)ns("warn",t,...s);else{let e=s[0];e&&e.isStackTrace?console.warn(e.getError(t)):console.warn(t,...s)}}function Ot(...s){s=Ah(s);let t="THREE."+s.shift();if(ns)ns("error",t,...s);else{let e=s[0];e&&e.isStackTrace?console.error(e.getError(t)):console.error(t,...s)}}function yi(...s){let t=s.join(" ");t in vc||(vc[t]=!0,Nt(...s))}function Rh(s,t,e){return new Promise(function(n,i){function r(){switch(s.clientWaitSync(t,s.SYNC_FLUSH_COMMANDS_BIT,0)){case s.WAIT_FAILED:i();break;case s.TIMEOUT_EXPIRED:setTimeout(r,e);break;default:n()}}setTimeout(r,e)})}var Ch={[Hr]:Hr,[Wr]:Yr,[qr]:qr,[ts]:Xr,[Vr]:Vr,[Yr]:Wr,[Kr]:Kr,[Xr]:ts},An=class{addEventListener(t,e){this._listeners===void 0&&(this._listeners={});let n=this._listeners;n[t]===void 0&&(n[t]=[]),n[t].indexOf(e)===-1&&n[t].push(e)}hasEventListener(t,e){let n=this._listeners;return n===void 0?!1:n[t]!==void 0&&n[t].indexOf(e)!==-1}removeEventListener(t,e){let n=this._listeners;if(n===void 0)return;let i=n[t];if(i!==void 0){let r=i.indexOf(e);r!==-1&&i.splice(r,1)}}dispatchEvent(t){let e=this._listeners;if(e===void 0)return;let n=e[t.type];if(n!==void 0){t.target=this;let i=n.slice(0);for(let r=0,a=i.length;r<a;r++)i[r].call(this,t);t.target=null}}},Xe=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"];var Lo=Math.PI/180,Ps=180/Math.PI;function sr(){let s=Math.random()*4294967295|0,t=Math.random()*4294967295|0,e=Math.random()*4294967295|0,n=Math.random()*4294967295|0;return(Xe[s&255]+Xe[s>>8&255]+Xe[s>>16&255]+Xe[s>>24&255]+"-"+Xe[t&255]+Xe[t>>8&255]+"-"+Xe[t>>16&15|64]+Xe[t>>24&255]+"-"+Xe[e&63|128]+Xe[e>>8&255]+"-"+Xe[e>>16&255]+Xe[e>>24&255]+Xe[n&255]+Xe[n>>8&255]+Xe[n>>16&255]+Xe[n>>24&255]).toLowerCase()}function Zt(s,t,e){return Math.max(t,Math.min(e,s))}function Yu(s,t){return(s%t+t)%t}function Do(s,t,e){return(1-e)*s+e*t}function Ph(s){return Math.pow(2,Math.floor(Math.log(s)/Math.LN2))}function Nl(s){switch(s.constructor){case Uint32Array:return 4294967295;case Uint16Array:return 65535;case Uint8Array:case Uint8ClampedArray:return 255;case Int32Array:return 2147483647;case Int16Array:return 32767;case Int8Array:return 127;default:return}}function Ku(s,t){if(t.constructor===Float32Array)return s;let e=Nl(t);if(e===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.max(s/e,-1)}function Zu(s,t){if(t.constructor===Float32Array)return s;let e=Nl(t);if(e===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.round(s*e)}var kl=class kl{constructor(t=0,e=0){this.x=t,this.y=e}get width(){return this.x}set width(t){this.x=t}get height(){return this.y}set height(t){this.y=t}set(t,e){return this.x=t,this.y=e,this}setScalar(t){return this.x=t,this.y=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;default:throw new Error("THREE.Vector2: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;default:throw new Error("THREE.Vector2: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y)}copy(t){return this.x=t.x,this.y=t.y,this}add(t){return this.x+=t.x,this.y+=t.y,this}addScalar(t){return this.x+=t,this.y+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this}subScalar(t){return this.x-=t,this.y-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this}multiply(t){return this.x*=t.x,this.y*=t.y,this}multiplyScalar(t){return this.x*=t,this.y*=t,this}divide(t){return this.x/=t.x,this.y/=t.y,this}divideScalar(t){return this.multiplyScalar(1/t)}applyMatrix3(t){let e=this.x,n=this.y,i=t.elements;return this.x=i[0]*e+i[3]*n+i[6],this.y=i[1]*e+i[4]*n+i[7],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this}clamp(t,e){return this.x=Zt(this.x,t.x,e.x),this.y=Zt(this.y,t.y,e.y),this}clampScalar(t,e){return this.x=Zt(this.x,t,e),this.y=Zt(this.y,t,e),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(Zt(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(t){return this.x*t.x+this.y*t.y}cross(t){return this.x*t.y-this.y*t.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let n=this.dot(t)/e;return Math.acos(Zt(n,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,n=this.y-t.y;return e*e+n*n}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this}equals(t){return t.x===this.x&&t.y===this.y}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this}rotateAround(t,e){let n=Math.cos(e),i=Math.sin(e),r=this.x-t.x,a=this.y-t.y;return this.x=r*n-a*i+t.x,this.y=r*i+a*n+t.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}};kl.prototype.isVector2=!0;var Vt=kl,je=class{constructor(t=0,e=0,n=0,i=1){this.isQuaternion=!0,this._x=t,this._y=e,this._z=n,this._w=i}static slerpFlat(t,e,n,i,r,a,o){let l=n[i+0],c=n[i+1],u=n[i+2],f=n[i+3],d=r[a+0],h=r[a+1],g=r[a+2],y=r[a+3];if(f!==y||l!==d||c!==h||u!==g){let p=l*d+c*h+u*g+f*y;p<0&&(d=-d,h=-h,g=-g,y=-y,p=-p);let m=1-o;if(p<.9995){let x=Math.acos(p),M=Math.sin(x);m=Math.sin(m*x)/M,o=Math.sin(o*x)/M,l=l*m+d*o,c=c*m+h*o,u=u*m+g*o,f=f*m+y*o}else{l=l*m+d*o,c=c*m+h*o,u=u*m+g*o,f=f*m+y*o;let x=1/Math.sqrt(l*l+c*c+u*u+f*f);l*=x,c*=x,u*=x,f*=x}}t[e]=l,t[e+1]=c,t[e+2]=u,t[e+3]=f}static multiplyQuaternionsFlat(t,e,n,i,r,a){let o=n[i],l=n[i+1],c=n[i+2],u=n[i+3],f=r[a],d=r[a+1],h=r[a+2],g=r[a+3];return t[e]=o*g+u*f+l*h-c*d,t[e+1]=l*g+u*d+c*f-o*h,t[e+2]=c*g+u*h+o*d-l*f,t[e+3]=u*g-o*f-l*d-c*h,t}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get w(){return this._w}set w(t){this._w=t,this._onChangeCallback()}set(t,e,n,i){return this._x=t,this._y=e,this._z=n,this._w=i,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(t){return this._x=t.x,this._y=t.y,this._z=t.z,this._w=t.w,this._onChangeCallback(),this}setFromEuler(t,e=!0){let n=t._x,i=t._y,r=t._z,a=t._order,o=Math.cos,l=Math.sin,c=o(n/2),u=o(i/2),f=o(r/2),d=l(n/2),h=l(i/2),g=l(r/2);switch(a){case"XYZ":this._x=d*u*f+c*h*g,this._y=c*h*f-d*u*g,this._z=c*u*g+d*h*f,this._w=c*u*f-d*h*g;break;case"YXZ":this._x=d*u*f+c*h*g,this._y=c*h*f-d*u*g,this._z=c*u*g-d*h*f,this._w=c*u*f+d*h*g;break;case"ZXY":this._x=d*u*f-c*h*g,this._y=c*h*f+d*u*g,this._z=c*u*g+d*h*f,this._w=c*u*f-d*h*g;break;case"ZYX":this._x=d*u*f-c*h*g,this._y=c*h*f+d*u*g,this._z=c*u*g-d*h*f,this._w=c*u*f+d*h*g;break;case"YZX":this._x=d*u*f+c*h*g,this._y=c*h*f+d*u*g,this._z=c*u*g-d*h*f,this._w=c*u*f-d*h*g;break;case"XZY":this._x=d*u*f-c*h*g,this._y=c*h*f-d*u*g,this._z=c*u*g+d*h*f,this._w=c*u*f+d*h*g;break;default:Nt("Quaternion: .setFromEuler() encountered an unknown order: "+a)}return e===!0&&this._onChangeCallback(),this}setFromAxisAngle(t,e){let n=e/2,i=Math.sin(n);return this._x=t.x*i,this._y=t.y*i,this._z=t.z*i,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(t){let e=t.elements,n=e[0],i=e[4],r=e[8],a=e[1],o=e[5],l=e[9],c=e[2],u=e[6],f=e[10],d=n+o+f;if(d>0){let h=.5/Math.sqrt(d+1);this._w=.25/h,this._x=(u-l)*h,this._y=(r-c)*h,this._z=(a-i)*h}else if(n>o&&n>f){let h=2*Math.sqrt(1+n-o-f);this._w=(u-l)/h,this._x=.25*h,this._y=(i+a)/h,this._z=(r+c)/h}else if(o>f){let h=2*Math.sqrt(1+o-n-f);this._w=(r-c)/h,this._x=(i+a)/h,this._y=.25*h,this._z=(l+u)/h}else{let h=2*Math.sqrt(1+f-n-o);this._w=(a-i)/h,this._x=(r+c)/h,this._y=(l+u)/h,this._z=.25*h}return this._onChangeCallback(),this}setFromUnitVectors(t,e){let n=t.dot(e)+1;return n<1e-8?(n=0,Math.abs(t.x)>Math.abs(t.z)?(this._x=-t.y,this._y=t.x,this._z=0,this._w=n):(this._x=0,this._y=-t.z,this._z=t.y,this._w=n)):(this._x=t.y*e.z-t.z*e.y,this._y=t.z*e.x-t.x*e.z,this._z=t.x*e.y-t.y*e.x,this._w=n),this.normalize()}angleTo(t){return 2*Math.acos(Math.abs(Zt(this.dot(t),-1,1)))}rotateTowards(t,e){let n=this.angleTo(t);if(n===0)return this;let i=Math.min(1,e/n);return this.slerp(t,i),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(t){return this._x*t._x+this._y*t._y+this._z*t._z+this._w*t._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let t=this.length();return t===0?(this._x=0,this._y=0,this._z=0,this._w=1):(t=1/t,this._x=this._x*t,this._y=this._y*t,this._z=this._z*t,this._w=this._w*t),this._onChangeCallback(),this}multiply(t){return this.multiplyQuaternions(this,t)}premultiply(t){return this.multiplyQuaternions(t,this)}multiplyQuaternions(t,e){let n=t._x,i=t._y,r=t._z,a=t._w,o=e._x,l=e._y,c=e._z,u=e._w;return this._x=n*u+a*o+i*c-r*l,this._y=i*u+a*l+r*o-n*c,this._z=r*u+a*c+n*l-i*o,this._w=a*u-n*o-i*l-r*c,this._onChangeCallback(),this}slerp(t,e){let n=t._x,i=t._y,r=t._z,a=t._w,o=this.dot(t);o<0&&(n=-n,i=-i,r=-r,a=-a,o=-o);let l=1-e;if(o<.9995){let c=Math.acos(o),u=Math.sin(c);l=Math.sin(l*c)/u,e=Math.sin(e*c)/u,this._x=this._x*l+n*e,this._y=this._y*l+i*e,this._z=this._z*l+r*e,this._w=this._w*l+a*e,this._onChangeCallback()}else this._x=this._x*l+n*e,this._y=this._y*l+i*e,this._z=this._z*l+r*e,this._w=this._w*l+a*e,this.normalize();return this}slerpQuaternions(t,e,n){return this.copy(t).slerp(e,n)}random(){let t=2*Math.PI*Math.random(),e=2*Math.PI*Math.random(),n=Math.random(),i=Math.sqrt(1-n),r=Math.sqrt(n);return this.set(i*Math.sin(t),i*Math.cos(t),r*Math.sin(e),r*Math.cos(e))}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._w===this._w}fromArray(t,e=0){return this._x=t[e],this._y=t[e+1],this._z=t[e+2],this._w=t[e+3],this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._w,t}fromBufferAttribute(t,e){return this._x=t.getX(e),this._y=t.getY(e),this._z=t.getZ(e),this._w=t.getW(e),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},zl=class zl{constructor(t=0,e=0,n=0){this.x=t,this.y=e,this.z=n}set(t,e,n){return n===void 0&&(n=this.z),this.x=t,this.y=e,this.z=n,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;default:throw new Error("THREE.Vector3: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("THREE.Vector3: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this}multiplyVectors(t,e){return this.x=t.x*e.x,this.y=t.y*e.y,this.z=t.z*e.z,this}applyEuler(t){return this.applyQuaternion(Mc.setFromEuler(t))}applyAxisAngle(t,e){return this.applyQuaternion(Mc.setFromAxisAngle(t,e))}applyMatrix3(t){let e=this.x,n=this.y,i=this.z,r=t.elements;return this.x=r[0]*e+r[3]*n+r[6]*i,this.y=r[1]*e+r[4]*n+r[7]*i,this.z=r[2]*e+r[5]*n+r[8]*i,this}applyNormalMatrix(t){return this.applyMatrix3(t).normalize()}applyMatrix4(t){let e=this.x,n=this.y,i=this.z,r=t.elements,a=1/(r[3]*e+r[7]*n+r[11]*i+r[15]);return this.x=(r[0]*e+r[4]*n+r[8]*i+r[12])*a,this.y=(r[1]*e+r[5]*n+r[9]*i+r[13])*a,this.z=(r[2]*e+r[6]*n+r[10]*i+r[14])*a,this}applyQuaternion(t){let e=this.x,n=this.y,i=this.z,r=t.x,a=t.y,o=t.z,l=t.w,c=2*(a*i-o*n),u=2*(o*e-r*i),f=2*(r*n-a*e);return this.x=e+l*c+a*f-o*u,this.y=n+l*u+o*c-r*f,this.z=i+l*f+r*u-a*c,this}project(t){return this.applyMatrix4(t.matrixWorldInverse).applyMatrix4(t.projectionMatrix)}unproject(t){return this.applyMatrix4(t.projectionMatrixInverse).applyMatrix4(t.matrixWorld)}transformDirection(t){let e=this.x,n=this.y,i=this.z,r=t.elements;return this.x=r[0]*e+r[4]*n+r[8]*i,this.y=r[1]*e+r[5]*n+r[9]*i,this.z=r[2]*e+r[6]*n+r[10]*i,this.normalize()}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this}divideScalar(t){return this.multiplyScalar(1/t)}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this}clamp(t,e){return this.x=Zt(this.x,t.x,e.x),this.y=Zt(this.y,t.y,e.y),this.z=Zt(this.z,t.z,e.z),this}clampScalar(t,e){return this.x=Zt(this.x,t,e),this.y=Zt(this.y,t,e),this.z=Zt(this.z,t,e),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(Zt(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this.z=t.z+(e.z-t.z)*n,this}cross(t){return this.crossVectors(this,t)}crossVectors(t,e){let n=t.x,i=t.y,r=t.z,a=e.x,o=e.y,l=e.z;return this.x=i*l-r*o,this.y=r*a-n*l,this.z=n*o-i*a,this}projectOnVector(t){let e=t.lengthSq();if(e===0)return this.set(0,0,0);let n=t.dot(this)/e;return this.copy(t).multiplyScalar(n)}projectOnPlane(t){return No.copy(this).projectOnVector(t),this.sub(No)}reflect(t){return this.sub(No.copy(t).multiplyScalar(2*this.dot(t)))}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let n=this.dot(t)/e;return Math.acos(Zt(n,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,n=this.y-t.y,i=this.z-t.z;return e*e+n*n+i*i}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)+Math.abs(this.z-t.z)}setFromSpherical(t){return this.setFromSphericalCoords(t.radius,t.phi,t.theta)}setFromSphericalCoords(t,e,n){let i=Math.sin(e)*t;return this.x=i*Math.sin(n),this.y=Math.cos(e)*t,this.z=i*Math.cos(n),this}setFromCylindrical(t){return this.setFromCylindricalCoords(t.radius,t.theta,t.y)}setFromCylindricalCoords(t,e,n){return this.x=t*Math.sin(e),this.y=n,this.z=t*Math.cos(e),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this}setFromMatrixScale(t){let e=this.setFromMatrixColumn(t,0).length(),n=this.setFromMatrixColumn(t,1).length(),i=this.setFromMatrixColumn(t,2).length();return this.x=e,this.y=n,this.z=i,this}setFromMatrixColumn(t,e){return this.fromArray(t.elements,e*4)}setFromMatrix3Column(t,e){return this.fromArray(t.elements,e*3)}setFromEuler(t){return this.x=t._x,this.y=t._y,this.z=t._z,this}setFromColor(t){return this.x=t.r,this.y=t.g,this.z=t.b,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let t=Math.random()*Math.PI*2,e=Math.random()*2-1,n=Math.sqrt(1-e*e);return this.x=n*Math.cos(t),this.y=e,this.z=n*Math.sin(t),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}};zl.prototype.isVector3=!0;var U=zl,No=new U,Mc=new je,Gl=class Gl{constructor(t,e,n,i,r,a,o,l,c){this.elements=[1,0,0,0,1,0,0,0,1],t!==void 0&&this.set(t,e,n,i,r,a,o,l,c)}set(t,e,n,i,r,a,o,l,c){let u=this.elements;return u[0]=t,u[1]=i,u[2]=o,u[3]=e,u[4]=r,u[5]=l,u[6]=n,u[7]=a,u[8]=c,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(t){let e=this.elements,n=t.elements;return e[0]=n[0],e[1]=n[1],e[2]=n[2],e[3]=n[3],e[4]=n[4],e[5]=n[5],e[6]=n[6],e[7]=n[7],e[8]=n[8],this}extractBasis(t,e,n){return t.setFromMatrix3Column(this,0),e.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(t){let e=t.elements;return this.set(e[0],e[4],e[8],e[1],e[5],e[9],e[2],e[6],e[10]),this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let n=t.elements,i=e.elements,r=this.elements,a=n[0],o=n[3],l=n[6],c=n[1],u=n[4],f=n[7],d=n[2],h=n[5],g=n[8],y=i[0],p=i[3],m=i[6],x=i[1],M=i[4],v=i[7],T=i[2],w=i[5],_=i[8];return r[0]=a*y+o*x+l*T,r[3]=a*p+o*M+l*w,r[6]=a*m+o*v+l*_,r[1]=c*y+u*x+f*T,r[4]=c*p+u*M+f*w,r[7]=c*m+u*v+f*_,r[2]=d*y+h*x+g*T,r[5]=d*p+h*M+g*w,r[8]=d*m+h*v+g*_,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[3]*=t,e[6]*=t,e[1]*=t,e[4]*=t,e[7]*=t,e[2]*=t,e[5]*=t,e[8]*=t,this}determinant(){let t=this.elements,e=t[0],n=t[1],i=t[2],r=t[3],a=t[4],o=t[5],l=t[6],c=t[7],u=t[8];return e*a*u-e*o*c-n*r*u+n*o*l+i*r*c-i*a*l}invert(){let t=this.elements,e=t[0],n=t[1],i=t[2],r=t[3],a=t[4],o=t[5],l=t[6],c=t[7],u=t[8],f=u*a-o*c,d=o*l-u*r,h=c*r-a*l,g=e*f+n*d+i*h;if(g===0)return this.set(0,0,0,0,0,0,0,0,0);let y=1/g;return t[0]=f*y,t[1]=(i*c-u*n)*y,t[2]=(o*n-i*a)*y,t[3]=d*y,t[4]=(u*e-i*l)*y,t[5]=(i*r-o*e)*y,t[6]=h*y,t[7]=(n*l-c*e)*y,t[8]=(a*e-n*r)*y,this}transpose(){let t,e=this.elements;return t=e[1],e[1]=e[3],e[3]=t,t=e[2],e[2]=e[6],e[6]=t,t=e[5],e[5]=e[7],e[7]=t,this}getNormalMatrix(t){return this.setFromMatrix4(t).invert().transpose()}transposeIntoArray(t){let e=this.elements;return t[0]=e[0],t[1]=e[3],t[2]=e[6],t[3]=e[1],t[4]=e[4],t[5]=e[7],t[6]=e[2],t[7]=e[5],t[8]=e[8],this}setUvTransform(t,e,n,i,r,a,o){let l=Math.cos(r),c=Math.sin(r);return this.set(n*l,n*c,-n*(l*a+c*o)+a+t,-i*c,i*l,-i*(-c*a+l*o)+o+e,0,0,1),this}scale(t,e){return yi("Matrix3: .scale() is deprecated. Use .makeScale() instead."),this.premultiply(Fo.makeScale(t,e)),this}rotate(t){return yi("Matrix3: .rotate() is deprecated. Use .makeRotation() instead."),this.premultiply(Fo.makeRotation(-t)),this}translate(t,e){return yi("Matrix3: .translate() is deprecated. Use .makeTranslation() instead."),this.premultiply(Fo.makeTranslation(t,e)),this}makeTranslation(t,e){return t.isVector2?this.set(1,0,t.x,0,1,t.y,0,0,1):this.set(1,0,t,0,1,e,0,0,1),this}makeRotation(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,-n,0,n,e,0,0,0,1),this}makeScale(t,e){return this.set(t,0,0,0,e,0,0,0,1),this}equals(t){let e=this.elements,n=t.elements;for(let i=0;i<9;i++)if(e[i]!==n[i])return!1;return!0}fromArray(t,e=0){for(let n=0;n<9;n++)this.elements[n]=t[n+e];return this}toArray(t=[],e=0){let n=this.elements;return t[e]=n[0],t[e+1]=n[1],t[e+2]=n[2],t[e+3]=n[3],t[e+4]=n[4],t[e+5]=n[5],t[e+6]=n[6],t[e+7]=n[7],t[e+8]=n[8],t}clone(){return new this.constructor().fromArray(this.elements)}};Gl.prototype.isMatrix3=!0;var Bt=Gl,Fo=new Bt,Sc=new Bt().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),bc=new Bt().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);function $u(){let s={enabled:!0,workingColorSpace:As,spaces:{},convert:function(i,r,a){return this.enabled===!1||r===a||!r||!a||(this.spaces[r].transfer===ae&&(i.r=Gn(i.r),i.g=Gn(i.g),i.b=Gn(i.b)),this.spaces[r].primaries!==this.spaces[a].primaries&&(i.applyMatrix3(this.spaces[r].toXYZ),i.applyMatrix3(this.spaces[a].fromXYZ)),this.spaces[a].transfer===ae&&(i.r=ji(i.r),i.g=ji(i.g),i.b=ji(i.b))),i},workingToColorSpace:function(i,r){return this.convert(i,this.workingColorSpace,r)},colorSpaceToWorking:function(i,r){return this.convert(i,r,this.workingColorSpace)},getPrimaries:function(i){return this.spaces[i].primaries},getTransfer:function(i){return i===Tn?Rs:this.spaces[i].transfer},getToneMappingMode:function(i){return this.spaces[i].outputColorSpaceConfig.toneMappingMode||"standard"},getLuminanceCoefficients:function(i,r=this.workingColorSpace){return i.fromArray(this.spaces[r].luminanceCoefficients)},define:function(i){Object.assign(this.spaces,i)},_getMatrix:function(i,r,a){return i.copy(this.spaces[a].fromXYZ).multiply(this.spaces[r].toXYZ)},_getDrawingBufferColorSpace:function(i){return this.spaces[i].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(i=this.workingColorSpace){return this.spaces[i].workingColorSpaceConfig.unpackColorSpace}},t=[.64,.33,.3,.6,.15,.06],e=[.2126,.7152,.0722],n=[.3127,.329];return s.define({[As]:{primaries:t,whitePoint:n,transfer:Rs,toXYZ:Sc,fromXYZ:bc,luminanceCoefficients:e,workingColorSpaceConfig:{unpackColorSpace:be},outputColorSpaceConfig:{drawingBufferColorSpace:be}},[be]:{primaries:t,whitePoint:n,transfer:ae,toXYZ:Sc,fromXYZ:bc,luminanceCoefficients:e,outputColorSpaceConfig:{drawingBufferColorSpace:be}}}),s}var Kt=$u();function Gn(s){return s<.04045?s*.0773993808:Math.pow(s*.9478672986+.0521327014,2.4)}function ji(s){return s<.0031308?s*12.92:1.055*Math.pow(s,.41666)-.055}var ki,Jr=class{static getDataURL(t,e="image/png"){if(/^data:/i.test(t.src)||typeof HTMLCanvasElement>"u")return t.src;let n;if(t instanceof HTMLCanvasElement)n=t;else{ki===void 0&&(ki=Cs("canvas")),ki.width=t.width,ki.height=t.height;let i=ki.getContext("2d");t instanceof ImageData?i.putImageData(t,0,0):i.drawImage(t,0,0,t.width,t.height),n=ki}return n.toDataURL(e)}static sRGBToLinear(t){if(typeof HTMLImageElement<"u"&&t instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&t instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&t instanceof ImageBitmap){let e=Cs("canvas");e.width=t.width,e.height=t.height;let n=e.getContext("2d");n.drawImage(t,0,0,t.width,t.height);let i=n.getImageData(0,0,t.width,t.height),r=i.data;for(let a=0;a<r.length;a++)r[a]=Gn(r[a]/255)*255;return n.putImageData(i,0,0),e}else if(t.data){let e=t.data.slice(0);for(let n=0;n<e.length;n++)e instanceof Uint8Array||e instanceof Uint8ClampedArray?e[n]=Math.floor(Gn(e[n]/255)*255):e[n]=Gn(e[n]);return{data:e,width:t.width,height:t.height}}else return Nt("ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),t}},Ju=0,is=class{constructor(t=null){this.isTextureSource=!0,Object.defineProperty(this,"id",{value:Ju++}),this.uuid=sr(),this.data=t,this.dataReady=!0,this.version=0}getSize(t){let e=this.data;return typeof HTMLVideoElement<"u"&&e instanceof HTMLVideoElement?t.set(e.videoWidth,e.videoHeight,0):typeof VideoFrame<"u"&&e instanceof VideoFrame?t.set(e.displayWidth,e.displayHeight,0):e!==null?t.set(e.width||0,e.height||0,e.depth||0):t.set(0,0,0),t}set needsUpdate(t){t===!0&&this.version++}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.images[this.uuid]!==void 0)return t.images[this.uuid];let n={uuid:this.uuid,url:""},i=this.data;if(i!==null){let r;if(Array.isArray(i)){r=[];for(let a=0,o=i.length;a<o;a++)i[a].isDataTexture?r.push(Uo(i[a].image)):r.push(Uo(i[a]))}else r=Uo(i);n.url=r}return e||(t.images[this.uuid]=n),n}};function Uo(s){return typeof HTMLImageElement<"u"&&s instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&s instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&s instanceof ImageBitmap?Jr.getDataURL(s):s.data?{data:Array.from(s.data),width:s.width,height:s.height,type:s.data.constructor.name}:(Nt("Texture: Unable to serialize Texture."),{})}var Qu=0,Oo=new U,Ge=class s extends An{constructor(t=s.DEFAULT_IMAGE,e=s.DEFAULT_MAPPING,n=en,i=en,r=Qe,a=hn,o=wn,l=nn,c=s.DEFAULT_ANISOTROPY,u=Tn){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:Qu++}),this.uuid=sr(),this.name="",this.source=new is(t),this.mipmaps=[],this.mapping=e,this.channel=0,this.wrapS=n,this.wrapT=i,this.magFilter=r,this.minFilter=a,this.anisotropy=c,this.format=o,this.internalFormat=null,this.type=l,this.offset=new Vt(0,0),this.repeat=new Vt(1,1),this.center=new Vt(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new Bt,this.generateMipmaps=!0,this.mipmapsAutoUpdate=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=u,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(t&&t.depth&&t.depth>1),this.pmremVersion=0,this.isPMREMTexture=!1,this.normalized=!1}get width(){return this.source.getSize(Oo).x}get height(){return this.source.getSize(Oo).y}get depth(){return this.source.getSize(Oo).z}get image(){return this.source.data}set image(t){this.source.data=t}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(t){return this.name=t.name,this.source=t.source,this.mipmaps=t.mipmaps.slice(0),this.mapping=t.mapping,this.channel=t.channel,this.wrapS=t.wrapS,this.wrapT=t.wrapT,this.magFilter=t.magFilter,this.minFilter=t.minFilter,this.anisotropy=t.anisotropy,this.format=t.format,this.internalFormat=t.internalFormat,this.type=t.type,this.normalized=t.normalized,this.offset.copy(t.offset),this.repeat.copy(t.repeat),this.center.copy(t.center),this.rotation=t.rotation,this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrix.copy(t.matrix),this.generateMipmaps=t.generateMipmaps,this.mipmapsAutoUpdate=t.mipmapsAutoUpdate,this.premultiplyAlpha=t.premultiplyAlpha,this.flipY=t.flipY,this.unpackAlignment=t.unpackAlignment,this.colorSpace=t.colorSpace,this.renderTarget=t.renderTarget,this.isRenderTargetTexture=t.isRenderTargetTexture,this.isPMREMTexture=t.isPMREMTexture,this.isArrayTexture=t.isArrayTexture,this.userData=JSON.parse(JSON.stringify(t.userData)),this.needsUpdate=!0,this}setValues(t){for(let e in t){let n=t[e];if(n===void 0){Nt(`Texture.setValues(): parameter '${e}' has value of undefined.`);continue}let i=this[e];if(i===void 0){Nt(`Texture.setValues(): property '${e}' does not exist.`);continue}i&&n&&i.isVector2&&n.isVector2||i&&n&&i.isVector3&&n.isVector3||i&&n&&i.isMatrix3&&n.isMatrix3?i.copy(n):this[e]=n}}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.textures[this.uuid]!==void 0)return t.textures[this.uuid];let n={metadata:{version:4.7,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(t).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,mipmapsAutoUpdate:this.mipmapsAutoUpdate,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),e||(t.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(t){if(this.mapping!==Sl)return t;if(t.applyMatrix3(this.matrix),t.x<0||t.x>1)switch(this.wrapS){case vi:t.x=t.x-Math.floor(t.x);break;case en:t.x=t.x<0?0:1;break;case Zr:Math.abs(Math.floor(t.x)%2)===1?t.x=Math.ceil(t.x)-t.x:t.x=t.x-Math.floor(t.x);break}if(t.y<0||t.y>1)switch(this.wrapT){case vi:t.y=t.y-Math.floor(t.y);break;case en:t.y=t.y<0?0:1;break;case Zr:Math.abs(Math.floor(t.y)%2)===1?t.y=Math.ceil(t.y)-t.y:t.y=t.y-Math.floor(t.y);break}return this.flipY&&(t.y=1-t.y),t}set needsUpdate(t){t===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(t){t===!0&&this.pmremVersion++}};Ge.DEFAULT_IMAGE=null;Ge.DEFAULT_MAPPING=Sl;Ge.DEFAULT_ANISOTROPY=1;var Hl=class Hl{constructor(t=0,e=0,n=0,i=1){this.x=t,this.y=e,this.z=n,this.w=i}get width(){return this.z}set width(t){this.z=t}get height(){return this.w}set height(t){this.w=t}set(t,e,n,i){return this.x=t,this.y=e,this.z=n,this.w=i,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this.w=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setW(t){return this.w=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;case 3:this.w=e;break;default:throw new Error("THREE.Vector4: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("THREE.Vector4: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this.w=t.w!==void 0?t.w:1,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this.w+=t.w,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this.w+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this.w=t.w+e.w,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this.w+=t.w*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this.w-=t.w,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this.w-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this.w=t.w-e.w,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this.w*=t.w,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this.w*=t,this}applyMatrix4(t){let e=this.x,n=this.y,i=this.z,r=this.w,a=t.elements;return this.x=a[0]*e+a[4]*n+a[8]*i+a[12]*r,this.y=a[1]*e+a[5]*n+a[9]*i+a[13]*r,this.z=a[2]*e+a[6]*n+a[10]*i+a[14]*r,this.w=a[3]*e+a[7]*n+a[11]*i+a[15]*r,this}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this.w/=t.w,this}divideScalar(t){return this.multiplyScalar(1/t)}setAxisAngleFromQuaternion(t){this.w=2*Math.acos(t.w);let e=Math.sqrt(1-t.w*t.w);return e<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=t.x/e,this.y=t.y/e,this.z=t.z/e),this}setAxisAngleFromRotationMatrix(t){let e,n,i,r,l=t.elements,c=l[0],u=l[4],f=l[8],d=l[1],h=l[5],g=l[9],y=l[2],p=l[6],m=l[10];if(Math.abs(u-d)<.01&&Math.abs(f-y)<.01&&Math.abs(g-p)<.01){if(Math.abs(u+d)<.1&&Math.abs(f+y)<.1&&Math.abs(g+p)<.1&&Math.abs(c+h+m-3)<.1)return this.set(1,0,0,0),this;e=Math.PI;let M=(c+1)/2,v=(h+1)/2,T=(m+1)/2,w=(u+d)/4,_=(f+y)/4,S=(g+p)/4;return M>v&&M>T?M<.01?(n=0,i=.707106781,r=.707106781):(n=Math.sqrt(M),i=w/n,r=_/n):v>T?v<.01?(n=.707106781,i=0,r=.707106781):(i=Math.sqrt(v),n=w/i,r=S/i):T<.01?(n=.707106781,i=.707106781,r=0):(r=Math.sqrt(T),n=_/r,i=S/r),this.set(n,i,r,e),this}let x=Math.sqrt((p-g)*(p-g)+(f-y)*(f-y)+(d-u)*(d-u));return Math.abs(x)<.001&&(x=1),this.x=(p-g)/x,this.y=(f-y)/x,this.z=(d-u)/x,this.w=Math.acos((c+h+m-1)/2),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this.w=e[15],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this.w=Math.min(this.w,t.w),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this.w=Math.max(this.w,t.w),this}clamp(t,e){return this.x=Zt(this.x,t.x,e.x),this.y=Zt(this.y,t.y,e.y),this.z=Zt(this.z,t.z,e.z),this.w=Zt(this.w,t.w,e.w),this}clampScalar(t,e){return this.x=Zt(this.x,t,e),this.y=Zt(this.y,t,e),this.z=Zt(this.z,t,e),this.w=Zt(this.w,t,e),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(Zt(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z+this.w*t.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this.w+=(t.w-this.w)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this.z=t.z+(e.z-t.z)*n,this.w=t.w+(e.w-t.w)*n,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z&&t.w===this.w}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this.w=t[e+3],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t[e+3]=this.w,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this.w=t.getW(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}};Hl.prototype.isVector4=!0;var ge=Hl,Qr=class extends An{constructor(t=1,e=1,n={}){super(),n=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:Qe,depthBuffer:!0,stencilBuffer:!1,resolveColorBuffer:!0,resolveDepthBuffer:!0,resolveStencilBuffer:!0,storeMultisampledColorBuffer:!0,storeMultisampledDepthBuffer:!0,storeMultisampledStencilBuffer:!0,depthTexture:null,samples:0,count:1,depth:1,multiview:!1,useArrayDepthTexture:!1},n),this.isRenderTarget=!0,this.width=t,this.height=e,this.depth=n.depth,this.scissor=new ge(0,0,t,e),this.scissorTest=!1,this.viewport=new ge(0,0,t,e),this.textures=[];let i=n.count;for(let r=0;r<i;r++)this.textures[r]=new Ge({width:t,height:e,depth:n.depth}),this.textures[r].isRenderTargetTexture=!0,this.textures[r].renderTarget=this;this._setTextureOptions(n),this.depthBuffer=n.depthBuffer,this.stencilBuffer=n.stencilBuffer,this.resolveColorBuffer=n.resolveColorBuffer,this.resolveDepthBuffer=n.resolveDepthBuffer,this.resolveStencilBuffer=n.resolveStencilBuffer,this.storeMultisampledColorBuffer=n.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=n.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=n.storeMultisampledStencilBuffer,this._depthTexture=null,this.depthTexture=n.depthTexture,this.samples=n.samples,this.multiview=n.multiview,this.useArrayDepthTexture=n.useArrayDepthTexture}_setTextureOptions(t={}){let e={minFilter:Qe,generateMipmaps:!1,flipY:!1,internalFormat:null};t.mapping!==void 0&&(e.mapping=t.mapping),t.wrapS!==void 0&&(e.wrapS=t.wrapS),t.wrapT!==void 0&&(e.wrapT=t.wrapT),t.wrapR!==void 0&&(e.wrapR=t.wrapR),t.magFilter!==void 0&&(e.magFilter=t.magFilter),t.minFilter!==void 0&&(e.minFilter=t.minFilter),t.format!==void 0&&(e.format=t.format),t.type!==void 0&&(e.type=t.type),t.anisotropy!==void 0&&(e.anisotropy=t.anisotropy),t.colorSpace!==void 0&&(e.colorSpace=t.colorSpace),t.flipY!==void 0&&(e.flipY=t.flipY),t.generateMipmaps!==void 0&&(e.generateMipmaps=t.generateMipmaps),t.mipmapsAutoUpdate!==void 0&&(e.mipmapsAutoUpdate=t.mipmapsAutoUpdate),t.internalFormat!==void 0&&(e.internalFormat=t.internalFormat);for(let n=0;n<this.textures.length;n++)this.textures[n].setValues(e)}get texture(){return this.textures[0]}set texture(t){this.textures[0]=t}set depthTexture(t){this._depthTexture!==null&&this._depthTexture.renderTarget===this&&(this._depthTexture.renderTarget=null),t!==null&&t.renderTarget===null&&(t.renderTarget=this),this._depthTexture=t}get depthTexture(){return this._depthTexture}setSize(t,e,n=1){if(this.width!==t||this.height!==e||this.depth!==n){this.width=t,this.height=e,this.depth=n;for(let i=0,r=this.textures.length;i<r;i++)this.textures[i].image.width=t,this.textures[i].image.height=e,this.textures[i].image.depth=n,this.textures[i].isData3DTexture!==!0&&(this.textures[i].isArrayTexture=this.textures[i].image.depth>1);this.dispose()}this.viewport.set(0,0,t,e),this.scissor.set(0,0,t,e)}clone(){return new this.constructor().copy(this)}copy(t){this.width=t.width,this.height=t.height,this.depth=t.depth,this.scissor.copy(t.scissor),this.scissorTest=t.scissorTest,this.viewport.copy(t.viewport),this.textures.length=0;for(let e=0,n=t.textures.length;e<n;e++){this.textures[e]=t.textures[e].clone(),this.textures[e].isRenderTargetTexture=!0,this.textures[e].renderTarget=this;let i=Object.assign({},t.textures[e].image);this.textures[e].source=new is(i)}if(this.depthBuffer=t.depthBuffer,this.stencilBuffer=t.stencilBuffer,this.resolveColorBuffer=t.resolveColorBuffer,this.resolveDepthBuffer=t.resolveDepthBuffer,this.resolveStencilBuffer=t.resolveStencilBuffer,this.storeMultisampledColorBuffer=t.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=t.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=t.storeMultisampledStencilBuffer,t.depthTexture!==null)if(t.depthTexture.renderTarget===t){let e=t.depthTexture.clone();e.renderTarget=null,this.depthTexture=e}else this.depthTexture=t.depthTexture;else this.depthTexture=null;return this.samples=t.samples,this.multiview=t.multiview,this.useArrayDepthTexture=t.useArrayDepthTexture,this}dispose(){this.dispatchEvent({type:"dispose"})}},on=class extends Qr{constructor(t=1,e=1,n={}){super(t,e,n),this.isWebGLRenderTarget=!0}},Is=class extends Ge{constructor(t=null,e=1,n=1,i=1){super(null),this.isDataArrayTexture=!0,this.image={data:t,width:e,height:n,depth:i},this.magFilter=Fe,this.minFilter=Fe,this.wrapR=en,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}copy(t){return super.copy(t),this.wrapR=t.wrapR,this}addLayerUpdate(t){this.layerUpdates.add(t)}clearLayerUpdates(){this.layerUpdates.clear()}};var jr=class extends Ge{constructor(t=null,e=1,n=1,i=1){super(null),this.isData3DTexture=!0,this.image={data:t,width:e,height:n,depth:i},this.magFilter=Fe,this.minFilter=Fe,this.wrapR=en,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}copy(t){return super.copy(t),this.wrapR=t.wrapR,this}};var ga=class ga{constructor(t,e,n,i,r,a,o,l,c,u,f,d,h,g,y,p){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],t!==void 0&&this.set(t,e,n,i,r,a,o,l,c,u,f,d,h,g,y,p)}set(t,e,n,i,r,a,o,l,c,u,f,d,h,g,y,p){let m=this.elements;return m[0]=t,m[4]=e,m[8]=n,m[12]=i,m[1]=r,m[5]=a,m[9]=o,m[13]=l,m[2]=c,m[6]=u,m[10]=f,m[14]=d,m[3]=h,m[7]=g,m[11]=y,m[15]=p,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new ga().fromArray(this.elements)}copy(t){let e=this.elements,n=t.elements;return e[0]=n[0],e[1]=n[1],e[2]=n[2],e[3]=n[3],e[4]=n[4],e[5]=n[5],e[6]=n[6],e[7]=n[7],e[8]=n[8],e[9]=n[9],e[10]=n[10],e[11]=n[11],e[12]=n[12],e[13]=n[13],e[14]=n[14],e[15]=n[15],this}copyPosition(t){let e=this.elements,n=t.elements;return e[12]=n[12],e[13]=n[13],e[14]=n[14],this}setFromMatrix3(t){let e=t.elements;return this.set(e[0],e[3],e[6],0,e[1],e[4],e[7],0,e[2],e[5],e[8],0,0,0,0,1),this}extractBasis(t,e,n){return this.determinantAffine()===0?(t.set(1,0,0),e.set(0,1,0),n.set(0,0,1),this):(t.setFromMatrixColumn(this,0),e.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this)}makeBasis(t,e,n){return this.set(t.x,e.x,n.x,0,t.y,e.y,n.y,0,t.z,e.z,n.z,0,0,0,0,1),this}extractRotation(t){if(t.determinantAffine()===0)return this.identity();let e=this.elements,n=t.elements,i=1/zi.setFromMatrixColumn(t,0).length(),r=1/zi.setFromMatrixColumn(t,1).length(),a=1/zi.setFromMatrixColumn(t,2).length();return e[0]=n[0]*i,e[1]=n[1]*i,e[2]=n[2]*i,e[3]=0,e[4]=n[4]*r,e[5]=n[5]*r,e[6]=n[6]*r,e[7]=0,e[8]=n[8]*a,e[9]=n[9]*a,e[10]=n[10]*a,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromEuler(t){let e=this.elements,n=t.x,i=t.y,r=t.z,a=Math.cos(n),o=Math.sin(n),l=Math.cos(i),c=Math.sin(i),u=Math.cos(r),f=Math.sin(r);if(t.order==="XYZ"){let d=a*u,h=a*f,g=o*u,y=o*f;e[0]=l*u,e[4]=-l*f,e[8]=c,e[1]=h+g*c,e[5]=d-y*c,e[9]=-o*l,e[2]=y-d*c,e[6]=g+h*c,e[10]=a*l}else if(t.order==="YXZ"){let d=l*u,h=l*f,g=c*u,y=c*f;e[0]=d+y*o,e[4]=g*o-h,e[8]=a*c,e[1]=a*f,e[5]=a*u,e[9]=-o,e[2]=h*o-g,e[6]=y+d*o,e[10]=a*l}else if(t.order==="ZXY"){let d=l*u,h=l*f,g=c*u,y=c*f;e[0]=d-y*o,e[4]=-a*f,e[8]=g+h*o,e[1]=h+g*o,e[5]=a*u,e[9]=y-d*o,e[2]=-a*c,e[6]=o,e[10]=a*l}else if(t.order==="ZYX"){let d=a*u,h=a*f,g=o*u,y=o*f;e[0]=l*u,e[4]=g*c-h,e[8]=d*c+y,e[1]=l*f,e[5]=y*c+d,e[9]=h*c-g,e[2]=-c,e[6]=o*l,e[10]=a*l}else if(t.order==="YZX"){let d=a*l,h=a*c,g=o*l,y=o*c;e[0]=l*u,e[4]=y-d*f,e[8]=g*f+h,e[1]=f,e[5]=a*u,e[9]=-o*u,e[2]=-c*u,e[6]=h*f+g,e[10]=d-y*f}else if(t.order==="XZY"){let d=a*l,h=a*c,g=o*l,y=o*c;e[0]=l*u,e[4]=-f,e[8]=c*u,e[1]=d*f+y,e[5]=a*u,e[9]=h*f-g,e[2]=g*f-h,e[6]=o*u,e[10]=y*f+d}return e[3]=0,e[7]=0,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromQuaternion(t){return this.compose(ju,t,td)}lookAt(t,e,n){let i=this.elements;return rn.subVectors(t,e),rn.lengthSq()===0&&(rn.z=1),rn.normalize(),jn.crossVectors(n,rn),jn.lengthSq()===0&&(Math.abs(n.z)===1?rn.x+=1e-4:rn.z+=1e-4,rn.normalize(),jn.crossVectors(n,rn)),jn.normalize(),xr.crossVectors(rn,jn),i[0]=jn.x,i[4]=xr.x,i[8]=rn.x,i[1]=jn.y,i[5]=xr.y,i[9]=rn.y,i[2]=jn.z,i[6]=xr.z,i[10]=rn.z,this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let n=t.elements,i=e.elements,r=this.elements,a=n[0],o=n[4],l=n[8],c=n[12],u=n[1],f=n[5],d=n[9],h=n[13],g=n[2],y=n[6],p=n[10],m=n[14],x=n[3],M=n[7],v=n[11],T=n[15],w=i[0],_=i[4],S=i[8],C=i[12],R=i[1],I=i[5],D=i[9],B=i[13],P=i[2],k=i[6],q=i[10],O=i[14],j=i[3],H=i[7],$=i[11],tt=i[15];return r[0]=a*w+o*R+l*P+c*j,r[4]=a*_+o*I+l*k+c*H,r[8]=a*S+o*D+l*q+c*$,r[12]=a*C+o*B+l*O+c*tt,r[1]=u*w+f*R+d*P+h*j,r[5]=u*_+f*I+d*k+h*H,r[9]=u*S+f*D+d*q+h*$,r[13]=u*C+f*B+d*O+h*tt,r[2]=g*w+y*R+p*P+m*j,r[6]=g*_+y*I+p*k+m*H,r[10]=g*S+y*D+p*q+m*$,r[14]=g*C+y*B+p*O+m*tt,r[3]=x*w+M*R+v*P+T*j,r[7]=x*_+M*I+v*k+T*H,r[11]=x*S+M*D+v*q+T*$,r[15]=x*C+M*B+v*O+T*tt,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[4]*=t,e[8]*=t,e[12]*=t,e[1]*=t,e[5]*=t,e[9]*=t,e[13]*=t,e[2]*=t,e[6]*=t,e[10]*=t,e[14]*=t,e[3]*=t,e[7]*=t,e[11]*=t,e[15]*=t,this}determinant(){let t=this.elements,e=t[0],n=t[4],i=t[8],r=t[12],a=t[1],o=t[5],l=t[9],c=t[13],u=t[2],f=t[6],d=t[10],h=t[14],g=t[3],y=t[7],p=t[11],m=t[15],x=l*h-c*d,M=o*h-c*f,v=o*d-l*f,T=a*h-c*u,w=a*d-l*u,_=a*f-o*u;return e*(y*x-p*M+m*v)-n*(g*x-p*T+m*w)+i*(g*M-y*T+m*_)-r*(g*v-y*w+p*_)}determinantAffine(){let t=this.elements,e=t[0],n=t[4],i=t[8],r=t[1],a=t[5],o=t[9],l=t[2],c=t[6],u=t[10];return e*(a*u-o*c)-n*(r*u-o*l)+i*(r*c-a*l)}transpose(){let t=this.elements,e;return e=t[1],t[1]=t[4],t[4]=e,e=t[2],t[2]=t[8],t[8]=e,e=t[6],t[6]=t[9],t[9]=e,e=t[3],t[3]=t[12],t[12]=e,e=t[7],t[7]=t[13],t[13]=e,e=t[11],t[11]=t[14],t[14]=e,this}setPosition(t,e,n){let i=this.elements;return t.isVector3?(i[12]=t.x,i[13]=t.y,i[14]=t.z):(i[12]=t,i[13]=e,i[14]=n),this}invert(){let t=this.elements,e=t[0],n=t[1],i=t[2],r=t[3],a=t[4],o=t[5],l=t[6],c=t[7],u=t[8],f=t[9],d=t[10],h=t[11],g=t[12],y=t[13],p=t[14],m=t[15],x=e*o-n*a,M=e*l-i*a,v=e*c-r*a,T=n*l-i*o,w=n*c-r*o,_=i*c-r*l,S=u*y-f*g,C=u*p-d*g,R=u*m-h*g,I=f*p-d*y,D=f*m-h*y,B=d*m-h*p,P=x*B-M*D+v*I+T*R-w*C+_*S;if(P===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let k=1/P;return t[0]=(o*B-l*D+c*I)*k,t[1]=(i*D-n*B-r*I)*k,t[2]=(y*_-p*w+m*T)*k,t[3]=(d*w-f*_-h*T)*k,t[4]=(l*R-a*B-c*C)*k,t[5]=(e*B-i*R+r*C)*k,t[6]=(p*v-g*_-m*M)*k,t[7]=(u*_-d*v+h*M)*k,t[8]=(a*D-o*R+c*S)*k,t[9]=(n*R-e*D-r*S)*k,t[10]=(g*w-y*v+m*x)*k,t[11]=(f*v-u*w-h*x)*k,t[12]=(o*C-a*I-l*S)*k,t[13]=(e*I-n*C+i*S)*k,t[14]=(y*M-g*T-p*x)*k,t[15]=(u*T-f*M+d*x)*k,this}scale(t){let e=this.elements,n=t.x,i=t.y,r=t.z;return e[0]*=n,e[4]*=i,e[8]*=r,e[1]*=n,e[5]*=i,e[9]*=r,e[2]*=n,e[6]*=i,e[10]*=r,e[3]*=n,e[7]*=i,e[11]*=r,this}getMaxScaleOnAxis(){let t=this.elements,e=t[0]*t[0]+t[1]*t[1]+t[2]*t[2],n=t[4]*t[4]+t[5]*t[5]+t[6]*t[6],i=t[8]*t[8]+t[9]*t[9]+t[10]*t[10];return Math.sqrt(Math.max(e,n,i))}makeTranslation(t,e,n){return t.isVector3?this.set(1,0,0,t.x,0,1,0,t.y,0,0,1,t.z,0,0,0,1):this.set(1,0,0,t,0,1,0,e,0,0,1,n,0,0,0,1),this}makeRotationX(t){let e=Math.cos(t),n=Math.sin(t);return this.set(1,0,0,0,0,e,-n,0,0,n,e,0,0,0,0,1),this}makeRotationY(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,0,n,0,0,1,0,0,-n,0,e,0,0,0,0,1),this}makeRotationZ(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,-n,0,0,n,e,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(t,e){let n=Math.cos(e),i=Math.sin(e),r=1-n,a=t.x,o=t.y,l=t.z,c=r*a,u=r*o;return this.set(c*a+n,c*o-i*l,c*l+i*o,0,c*o+i*l,u*o+n,u*l-i*a,0,c*l-i*o,u*l+i*a,r*l*l+n,0,0,0,0,1),this}makeScale(t,e,n){return this.set(t,0,0,0,0,e,0,0,0,0,n,0,0,0,0,1),this}makeShear(t,e,n,i,r,a){return this.set(1,n,r,0,t,1,a,0,e,i,1,0,0,0,0,1),this}compose(t,e,n){let i=this.elements,r=e._x,a=e._y,o=e._z,l=e._w,c=r+r,u=a+a,f=o+o,d=r*c,h=r*u,g=r*f,y=a*u,p=a*f,m=o*f,x=l*c,M=l*u,v=l*f,T=n.x,w=n.y,_=n.z;return i[0]=(1-(y+m))*T,i[1]=(h+v)*T,i[2]=(g-M)*T,i[3]=0,i[4]=(h-v)*w,i[5]=(1-(d+m))*w,i[6]=(p+x)*w,i[7]=0,i[8]=(g+M)*_,i[9]=(p-x)*_,i[10]=(1-(d+y))*_,i[11]=0,i[12]=t.x,i[13]=t.y,i[14]=t.z,i[15]=1,this}decompose(t,e,n){let i=this.elements;t.x=i[12],t.y=i[13],t.z=i[14];let r=this.determinantAffine();if(r===0)return n.set(1,1,1),e.identity(),this;let a=zi.set(i[0],i[1],i[2]).length(),o=zi.set(i[4],i[5],i[6]).length(),l=zi.set(i[8],i[9],i[10]).length();r<0&&(a=-a),xn.copy(this);let c=1/a,u=1/o,f=1/l;return xn.elements[0]*=c,xn.elements[1]*=c,xn.elements[2]*=c,xn.elements[4]*=u,xn.elements[5]*=u,xn.elements[6]*=u,xn.elements[8]*=f,xn.elements[9]*=f,xn.elements[10]*=f,e.setFromRotationMatrix(xn),n.x=a,n.y=o,n.z=l,this}makePerspective(t,e,n,i,r,a,o=fn,l=!1){let c=this.elements,u=2*r/(e-t),f=2*r/(n-i),d=(e+t)/(e-t),h=(n+i)/(n-i),g,y;if(l)g=r/(a-r),y=a*r/(a-r);else if(o===fn)g=-(a+r)/(a-r),y=-2*a*r/(a-r);else if(o===es)g=-a/(a-r),y=-a*r/(a-r);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+o);return c[0]=u,c[4]=0,c[8]=d,c[12]=0,c[1]=0,c[5]=f,c[9]=h,c[13]=0,c[2]=0,c[6]=0,c[10]=g,c[14]=y,c[3]=0,c[7]=0,c[11]=-1,c[15]=0,this}makeOrthographic(t,e,n,i,r,a,o=fn,l=!1){let c=this.elements,u=2/(e-t),f=2/(n-i),d=-(e+t)/(e-t),h=-(n+i)/(n-i),g,y;if(l)g=1/(a-r),y=a/(a-r);else if(o===fn)g=-2/(a-r),y=-(a+r)/(a-r);else if(o===es)g=-1/(a-r),y=-r/(a-r);else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+o);return c[0]=u,c[4]=0,c[8]=0,c[12]=d,c[1]=0,c[5]=f,c[9]=0,c[13]=h,c[2]=0,c[6]=0,c[10]=g,c[14]=y,c[3]=0,c[7]=0,c[11]=0,c[15]=1,this}equals(t){let e=this.elements,n=t.elements;for(let i=0;i<16;i++)if(e[i]!==n[i])return!1;return!0}fromArray(t,e=0){for(let n=0;n<16;n++)this.elements[n]=t[n+e];return this}toArray(t=[],e=0){let n=this.elements;return t[e]=n[0],t[e+1]=n[1],t[e+2]=n[2],t[e+3]=n[3],t[e+4]=n[4],t[e+5]=n[5],t[e+6]=n[6],t[e+7]=n[7],t[e+8]=n[8],t[e+9]=n[9],t[e+10]=n[10],t[e+11]=n[11],t[e+12]=n[12],t[e+13]=n[13],t[e+14]=n[14],t[e+15]=n[15],t}};ga.prototype.isMatrix4=!0;var ne=ga,zi=new U,xn=new ne,ju=new U(0,0,0),td=new U(1,1,1),jn=new U,xr=new U,rn=new U,wc=new ne,Tc=new je,Mn=class s{constructor(t=0,e=0,n=0,i=s.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=e,this._z=n,this._order=i}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get order(){return this._order}set order(t){this._order=t,this._onChangeCallback()}set(t,e,n,i=this._order){return this._x=t,this._y=e,this._z=n,this._order=i,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(t){return this._x=t._x,this._y=t._y,this._z=t._z,this._order=t._order,this._onChangeCallback(),this}setFromRotationMatrix(t,e=this._order,n=!0){let i=t.elements,r=i[0],a=i[4],o=i[8],l=i[1],c=i[5],u=i[9],f=i[2],d=i[6],h=i[10];switch(e){case"XYZ":this._y=Math.asin(Zt(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(-u,h),this._z=Math.atan2(-a,r)):(this._x=Math.atan2(d,c),this._z=0);break;case"YXZ":this._x=Math.asin(-Zt(u,-1,1)),Math.abs(u)<.9999999?(this._y=Math.atan2(o,h),this._z=Math.atan2(l,c)):(this._y=Math.atan2(-f,r),this._z=0);break;case"ZXY":this._x=Math.asin(Zt(d,-1,1)),Math.abs(d)<.9999999?(this._y=Math.atan2(-f,h),this._z=Math.atan2(-a,c)):(this._y=0,this._z=Math.atan2(l,r));break;case"ZYX":this._y=Math.asin(-Zt(f,-1,1)),Math.abs(f)<.9999999?(this._x=Math.atan2(d,h),this._z=Math.atan2(l,r)):(this._x=0,this._z=Math.atan2(-a,c));break;case"YZX":this._z=Math.asin(Zt(l,-1,1)),Math.abs(l)<.9999999?(this._x=Math.atan2(-u,c),this._y=Math.atan2(-f,r)):(this._x=0,this._y=Math.atan2(o,h));break;case"XZY":this._z=Math.asin(-Zt(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(d,c),this._y=Math.atan2(o,r)):(this._x=Math.atan2(-u,h),this._y=0);break;default:Nt("Euler: .setFromRotationMatrix() encountered an unknown order: "+e)}return this._order=e,n===!0&&this._onChangeCallback(),this}setFromQuaternion(t,e,n){return wc.makeRotationFromQuaternion(t),this.setFromRotationMatrix(wc,e,n)}setFromVector3(t,e=this._order){return this.set(t.x,t.y,t.z,e)}reorder(t){return Tc.setFromEuler(this),this.setFromQuaternion(Tc,t)}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._order===this._order}fromArray(t){return this._x=t[0],this._y=t[1],this._z=t[2],t[3]!==void 0&&(this._order=t[3]),this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._order,t}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};Mn.DEFAULT_ORDER="XYZ";var Ls=class{constructor(){this.mask=1}set(t){this.mask=(1<<t|0)>>>0}enable(t){this.mask|=1<<t|0}enableAll(){this.mask=-1}toggle(t){this.mask^=1<<t|0}disable(t){this.mask&=~(1<<t|0)}disableAll(){this.mask=0}test(t){return(this.mask&t.mask)!==0}isEnabled(t){return(this.mask&(1<<t|0))!==0}},ed=0,Ec=new U,Gi=new je,Un=new ne,_r=new U,vs=new U,nd=new U,id=new je,Ac=new U(1,0,0),Rc=new U(0,1,0),Cc=new U(0,0,1),Pc={type:"added"},sd={type:"removed"},Hi={type:"childadded",child:null},Bo={type:"childremoved",child:null},Ae=class s extends An{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:ed++}),this.uuid=sr(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=s.DEFAULT_UP.clone();let t=new U,e=new Mn,n=new je,i=new U(1,1,1);function r(){n.setFromEuler(e,!1)}function a(){e.setFromQuaternion(n,void 0,!1)}e._onChange(r),n._onChange(a),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:e},quaternion:{configurable:!0,enumerable:!0,value:n},scale:{configurable:!0,enumerable:!0,value:i},modelViewMatrix:{value:new ne},normalMatrix:{value:new Bt}}),this.matrix=new ne,this.matrixWorld=new ne,this.matrixAutoUpdate=s.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=s.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new Ls,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(t){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(t),this.matrix.decompose(this.position,this.quaternion,this.scale),this.pivot!==null&&this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot)}applyQuaternion(t){return this.quaternion.premultiply(t),this}setRotationFromAxisAngle(t,e){this.quaternion.setFromAxisAngle(t,e)}setRotationFromEuler(t){this.quaternion.setFromEuler(t,!0)}setRotationFromMatrix(t){this.quaternion.setFromRotationMatrix(t)}setRotationFromQuaternion(t){this.quaternion.copy(t)}rotateOnAxis(t,e){return Gi.setFromAxisAngle(t,e),this.quaternion.multiply(Gi),this}rotateOnWorldAxis(t,e){return Gi.setFromAxisAngle(t,e),this.quaternion.premultiply(Gi),this}rotateX(t){return this.rotateOnAxis(Ac,t)}rotateY(t){return this.rotateOnAxis(Rc,t)}rotateZ(t){return this.rotateOnAxis(Cc,t)}translateOnAxis(t,e){return Ec.copy(t).applyQuaternion(this.quaternion),this.position.add(Ec.multiplyScalar(e)),this}translateX(t){return this.translateOnAxis(Ac,t)}translateY(t){return this.translateOnAxis(Rc,t)}translateZ(t){return this.translateOnAxis(Cc,t)}localToWorld(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(this.matrixWorld)}worldToLocal(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(Un.copy(this.matrixWorld).invert())}lookAt(t,e,n){t.isVector3?_r.copy(t):_r.set(t,e,n);let i=this.parent;this.updateWorldMatrix(!0,!1),vs.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?Un.lookAt(vs,_r,this.up):Un.lookAt(_r,vs,this.up),this.quaternion.setFromRotationMatrix(Un),i&&(Un.extractRotation(i.matrixWorld),Gi.setFromRotationMatrix(Un),this.quaternion.premultiply(Gi.invert()))}add(t){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.add(arguments[e]);return this}return t===this?(Ot("Object3D.add: object can't be added as a child of itself.",t),this):(t&&t.isObject3D?(t.removeFromParent(),t.parent=this,this.children.push(t),t.dispatchEvent(Pc),Hi.child=t,this.dispatchEvent(Hi),Hi.child=null):Ot("Object3D.add: object not an instance of THREE.Object3D.",t),this)}remove(t){if(arguments.length>1){for(let n=0;n<arguments.length;n++)this.remove(arguments[n]);return this}let e=this.children.indexOf(t);return e!==-1&&(t.parent=null,this.children.splice(e,1),t.dispatchEvent(sd),Bo.child=t,this.dispatchEvent(Bo),Bo.child=null),this}removeFromParent(){let t=this.parent;return t!==null&&t.remove(this),this}clear(){return this.remove(...this.children)}attach(t){return this.updateWorldMatrix(!0,!1),Un.copy(this.matrixWorld).invert(),t.parent!==null&&(t.parent.updateWorldMatrix(!0,!1),Un.multiply(t.parent.matrixWorld)),t.applyMatrix4(Un),t.removeFromParent(),t.parent=this,this.children.push(t),t.updateWorldMatrix(!1,!0),t.dispatchEvent(Pc),Hi.child=t,this.dispatchEvent(Hi),Hi.child=null,this}getObjectById(t){return this.getObjectByProperty("id",t)}getObjectByName(t){return this.getObjectByProperty("name",t)}getObjectByProperty(t,e){if(this[t]===e)return this;for(let n=0,i=this.children.length;n<i;n++){let a=this.children[n].getObjectByProperty(t,e);if(a!==void 0)return a}}getObjectsByProperty(t,e,n=[]){this[t]===e&&n.push(this);let i=this.children;for(let r=0,a=i.length;r<a;r++)i[r].getObjectsByProperty(t,e,n);return n}getWorldPosition(t){return this.updateWorldMatrix(!0,!1),t.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(vs,t,nd),t}getWorldScale(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(vs,id,t),t}getWorldDirection(t){this.updateWorldMatrix(!0,!1);let e=this.matrixWorld.elements;return t.set(e[8],e[9],e[10]).normalize()}raycast(){}intersectsFrustum(){return!0}traverse(t){t(this);let e=this.children;for(let n=0,i=e.length;n<i;n++)e[n].traverse(t)}traverseVisible(t){if(this.visible===!1)return;t(this);let e=this.children;for(let n=0,i=e.length;n<i;n++)e[n].traverseVisible(t)}traverseAncestors(t){let e=this.parent;e!==null&&(t(e),e.traverseAncestors(t))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);let t=this.pivot;if(t!==null){let e=t.x,n=t.y,i=t.z,r=this.matrix.elements;r[12]+=e-r[0]*e-r[4]*n-r[8]*i,r[13]+=n-r[1]*e-r[5]*n-r[9]*i,r[14]+=i-r[2]*e-r[6]*n-r[10]*i}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(t){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||t)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,t=!0);let e=this.children;for(let n=0,i=e.length;n<i;n++)e[n].updateMatrixWorld(t)}updateWorldMatrix(t,e,n=!1){let i=this.parent;if(t===!0&&i!==null&&i.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||n)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,n=!0),e===!0){let r=this.children;for(let a=0,o=r.length;a<o;a++)r[a].updateWorldMatrix(!1,!0,n)}}toJSON(t){let e=t===void 0||typeof t=="string",n={};e&&(t={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.7,type:"Object",generator:"Object3D.toJSON"});let i={};i.uuid=this.uuid,i.type=this.type,i.name=this.name,i.castShadow=this.castShadow,i.receiveShadow=this.receiveShadow,i.visible=this.visible,i.frustumCulled=this.frustumCulled,i.renderOrder=this.renderOrder,i.static=this.static,i.matrixAutoUpdate=this.matrixAutoUpdate,Object.keys(this.userData).length>0&&(i.userData=this.userData),i.layers=this.layers.mask,i.matrix=this.matrix.toArray(),i.up=this.up.toArray(),this.pivot!==null&&(i.pivot=this.pivot.toArray()),this.morphTargetDictionary!==void 0&&(i.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(i.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isInstancedMesh&&(i.type="InstancedMesh",i.count=this.count,i.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(i.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(i.type="BatchedMesh",i.perObjectFrustumCulled=this.perObjectFrustumCulled,i.sortObjects=this.sortObjects,i.drawRanges=this._drawRanges,i.reservedRanges=this._reservedRanges,i.geometryInfo=this._geometryInfo.map(o=>({...o,boundingBox:o.boundingBox?o.boundingBox.toJSON():void 0,boundingSphere:o.boundingSphere?o.boundingSphere.toJSON():void 0})),i.instanceInfo=this._instanceInfo.map(o=>({...o})),i.availableInstanceIds=this._availableInstanceIds.slice(),i.availableGeometryIds=this._availableGeometryIds.slice(),i.nextIndexStart=this._nextIndexStart,i.nextVertexStart=this._nextVertexStart,i.geometryCount=this._geometryCount,i.maxInstanceCount=this._maxInstanceCount,i.maxVertexCount=this._maxVertexCount,i.maxIndexCount=this._maxIndexCount,i.geometryInitialized=this._geometryInitialized,i.matricesTexture=this._matricesTexture.toJSON(t),i.indirectTexture=this._indirectTexture.toJSON(t),this._colorsTexture!==null&&(i.colorsTexture=this._colorsTexture.toJSON(t)),this.boundingSphere!==null&&(i.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(i.boundingBox=this.boundingBox.toJSON()));function r(o,l){return o[l.uuid]===void 0&&(o[l.uuid]=l.toJSON(t)),l.uuid}if(this.isScene)this.background&&(this.background.isColor?i.background=this.background.toJSON():this.background.isTexture&&(i.background=this.background.toJSON(t).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(i.environment=this.environment.toJSON(t).uuid);else if(this.isMesh||this.isLine||this.isPoints){i.geometry=r(t.geometries,this.geometry);let o=this.geometry.parameters;if(o!==void 0&&o.shapes!==void 0){let l=o.shapes;if(Array.isArray(l))for(let c=0,u=l.length;c<u;c++){let f=l[c];r(t.shapes,f)}else r(t.shapes,l)}}if(this.isSkinnedMesh&&(i.bindMode=this.bindMode,i.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(r(t.skeletons,this.skeleton),i.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){let o=[];for(let l=0,c=this.material.length;l<c;l++)o.push(r(t.materials,this.material[l]));i.material=o}else i.material=r(t.materials,this.material);if(this.children.length>0){i.children=[];for(let o=0;o<this.children.length;o++)i.children.push(this.children[o].toJSON(t).object)}if(this.animations.length>0){i.animations=[];for(let o=0;o<this.animations.length;o++){let l=this.animations[o];i.animations.push(r(t.animations,l))}}if(e){let o=a(t.geometries),l=a(t.materials),c=a(t.textures),u=a(t.images),f=a(t.shapes),d=a(t.skeletons),h=a(t.animations),g=a(t.nodes);o.length>0&&(n.geometries=o),l.length>0&&(n.materials=l),c.length>0&&(n.textures=c),u.length>0&&(n.images=u),f.length>0&&(n.shapes=f),d.length>0&&(n.skeletons=d),h.length>0&&(n.animations=h),g.length>0&&(n.nodes=g)}return n.object=i,n;function a(o){let l=[];for(let c in o){let u=o[c];delete u.metadata,l.push(u)}return l}}clone(t){return new this.constructor().copy(this,t)}copy(t,e=!0){if(this.name=t.name,this.up.copy(t.up),this.position.copy(t.position),this.rotation.order=t.rotation.order,this.quaternion.copy(t.quaternion),this.scale.copy(t.scale),this.pivot=t.pivot!==null?t.pivot.clone():null,this.matrix.copy(t.matrix),this.matrixWorld.copy(t.matrixWorld),this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrixWorldAutoUpdate=t.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=t.matrixWorldNeedsUpdate,this.layers.mask=t.layers.mask,this.visible=t.visible,this.castShadow=t.castShadow,this.receiveShadow=t.receiveShadow,this.frustumCulled=t.frustumCulled,this.renderOrder=t.renderOrder,this.static=t.static,this.animations=t.animations.slice(),this.userData=JSON.parse(JSON.stringify(t.userData)),e===!0)for(let n=0;n<t.children.length;n++){let i=t.children[n];this.add(i.clone())}return this}dispose(){this.dispatchEvent({type:"dispose"})}};Ae.DEFAULT_UP=new U(0,1,0);Ae.DEFAULT_MATRIX_AUTO_UPDATE=!0;Ae.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;var Ee=class extends Ae{constructor(){super(),this.isGroup=!0,this.type="Group"}},rd={type:"move"},ss=class{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new Ee,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new Ee,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new U,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new U),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new Ee,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new U,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new U,this._grip.eventsEnabled=!1),this._grip}dispatchEvent(t){return this._targetRay!==null&&this._targetRay.dispatchEvent(t),this._grip!==null&&this._grip.dispatchEvent(t),this._hand!==null&&this._hand.dispatchEvent(t),this}connect(t){if(t&&t.hand){let e=this._hand;if(e)for(let n of t.hand.values())this._getHandJoint(e,n)}return this.dispatchEvent({type:"connected",data:t}),this}disconnect(t){return this.dispatchEvent({type:"disconnected",data:t}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(t,e,n){let i=null,r=null,a=null,o=this._targetRay,l=this._grip,c=this._hand;if(t&&e.session.visibilityState!=="visible-blurred"){if(c&&t.hand){a=!0;for(let y of t.hand.values()){let p=e.getJointPose(y,n),m=this._getHandJoint(c,y);p!==null&&(m.matrix.fromArray(p.transform.matrix),m.matrix.decompose(m.position,m.quaternion,m.scale),m.matrixWorldNeedsUpdate=!0,m.jointRadius=p.radius),m.visible=p!==null}let u=c.joints["index-finger-tip"],f=c.joints["thumb-tip"],d=u.position.distanceTo(f.position),h=.02,g=.005;c.inputState.pinching&&d>h+g?(c.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:t.handedness,target:this})):!c.inputState.pinching&&d<=h-g&&(c.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:t.handedness,target:this}))}else l!==null&&t.gripSpace&&(r=e.getPose(t.gripSpace,n),r!==null&&(l.matrix.fromArray(r.transform.matrix),l.matrix.decompose(l.position,l.quaternion,l.scale),l.matrixWorldNeedsUpdate=!0,r.linearVelocity?(l.hasLinearVelocity=!0,l.linearVelocity.copy(r.linearVelocity)):l.hasLinearVelocity=!1,r.angularVelocity?(l.hasAngularVelocity=!0,l.angularVelocity.copy(r.angularVelocity)):l.hasAngularVelocity=!1,l.eventsEnabled&&l.dispatchEvent({type:"gripUpdated",data:t,target:this})));o!==null&&(i=e.getPose(t.targetRaySpace,n),i===null&&r!==null&&(i=r),i!==null&&(o.matrix.fromArray(i.transform.matrix),o.matrix.decompose(o.position,o.quaternion,o.scale),o.matrixWorldNeedsUpdate=!0,i.linearVelocity?(o.hasLinearVelocity=!0,o.linearVelocity.copy(i.linearVelocity)):o.hasLinearVelocity=!1,i.angularVelocity?(o.hasAngularVelocity=!0,o.angularVelocity.copy(i.angularVelocity)):o.hasAngularVelocity=!1,this.dispatchEvent(rd)))}return o!==null&&(o.visible=i!==null),l!==null&&(l.visible=r!==null),c!==null&&(c.visible=a!==null),this}_getHandJoint(t,e){if(t.joints[e.jointName]===void 0){let n=new Ee;n.matrixAutoUpdate=!1,n.visible=!1,t.joints[e.jointName]=n,t.add(n)}return t.joints[e.jointName]}},Ih={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},ti={h:0,s:0,l:0},yr={h:0,s:0,l:0};function ko(s,t,e){return e<0&&(e+=1),e>1&&(e-=1),e<1/6?s+(t-s)*6*e:e<1/2?t:e<2/3?s+(t-s)*6*(2/3-e):s}var vt=class{constructor(t,e,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(t,e,n)}set(t,e,n){if(e===void 0&&n===void 0){let i=t;i&&i.isColor?this.copy(i):typeof i=="number"?this.setHex(i):typeof i=="string"&&this.setStyle(i)}else this.setRGB(t,e,n);return this}setScalar(t){return this.r=t,this.g=t,this.b=t,this}setHex(t,e=be){return t=Math.floor(t),this.r=(t>>16&255)/255,this.g=(t>>8&255)/255,this.b=(t&255)/255,Kt.colorSpaceToWorking(this,e),this}setRGB(t,e,n,i=Kt.workingColorSpace){return this.r=t,this.g=e,this.b=n,Kt.colorSpaceToWorking(this,i),this}setHSL(t,e,n,i=Kt.workingColorSpace){if(t=Yu(t,1),e=Zt(e,0,1),n=Zt(n,0,1),e===0)this.r=this.g=this.b=n;else{let r=n<=.5?n*(1+e):n+e-n*e,a=2*n-r;this.r=ko(a,r,t+1/3),this.g=ko(a,r,t),this.b=ko(a,r,t-1/3)}return Kt.colorSpaceToWorking(this,i),this}setStyle(t,e=be){function n(r){r!==void 0&&parseFloat(r)<1&&Nt("Color: Alpha component of "+t+" will be ignored.")}let i;if(i=/^(\w+)\(([^\)]*)\)/.exec(t)){let r,a=i[1],o=i[2];switch(a){case"rgb":case"rgba":if(r=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(r[4]),this.setRGB(Math.min(255,parseInt(r[1],10))/255,Math.min(255,parseInt(r[2],10))/255,Math.min(255,parseInt(r[3],10))/255,e);if(r=/^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(r[4]),this.setRGB(Math.min(100,parseFloat(r[1]))/100,Math.min(100,parseFloat(r[2]))/100,Math.min(100,parseFloat(r[3]))/100,e);break;case"hsl":case"hsla":if(r=/^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(r[4]),this.setHSL(parseFloat(r[1])/360,parseFloat(r[2])/100,parseFloat(r[3])/100,e);break;default:Nt("Color: Unknown color model "+t)}}else if(i=/^\#([A-Fa-f\d]+)$/.exec(t)){let r=i[1],a=r.length;if(a===3)return this.setRGB(parseInt(r.charAt(0),16)/15,parseInt(r.charAt(1),16)/15,parseInt(r.charAt(2),16)/15,e);if(a===6)return this.setHex(parseInt(r,16),e);Nt("Color: Invalid hex color "+t)}else if(t&&t.length>0)return this.setColorName(t,e);return this}setColorName(t,e=be){let n=Ih[t.toLowerCase()];return n!==void 0?this.setHex(n,e):Nt("Color: Unknown color "+t),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(t){return this.r=t.r,this.g=t.g,this.b=t.b,this}copySRGBToLinear(t){return this.r=Gn(t.r),this.g=Gn(t.g),this.b=Gn(t.b),this}copyLinearToSRGB(t){return this.r=ji(t.r),this.g=ji(t.g),this.b=ji(t.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(t=be){return Kt.workingToColorSpace(Ye.copy(this),t),Math.round(Zt(Ye.r*255,0,255))*65536+Math.round(Zt(Ye.g*255,0,255))*256+Math.round(Zt(Ye.b*255,0,255))}getHexString(t=be){return("000000"+this.getHex(t).toString(16)).slice(-6)}getHSL(t,e=Kt.workingColorSpace){Kt.workingToColorSpace(Ye.copy(this),e);let n=Ye.r,i=Ye.g,r=Ye.b,a=Math.max(n,i,r),o=Math.min(n,i,r),l,c,u=(o+a)/2;if(o===a)l=0,c=0;else{let f=a-o;switch(c=u<=.5?f/(a+o):f/(2-a-o),a){case n:l=(i-r)/f+(i<r?6:0);break;case i:l=(r-n)/f+2;break;case r:l=(n-i)/f+4;break}l/=6}return t.h=l,t.s=c,t.l=u,t}getRGB(t,e=Kt.workingColorSpace){return Kt.workingToColorSpace(Ye.copy(this),e),t.r=Ye.r,t.g=Ye.g,t.b=Ye.b,t}getStyle(t=be){Kt.workingToColorSpace(Ye.copy(this),t);let e=Ye.r,n=Ye.g,i=Ye.b;return t!==be?`color(${t} ${e.toFixed(3)} ${n.toFixed(3)} ${i.toFixed(3)})`:`rgb(${Math.round(e*255)},${Math.round(n*255)},${Math.round(i*255)})`}offsetHSL(t,e,n){return this.getHSL(ti),this.setHSL(ti.h+t,ti.s+e,ti.l+n)}add(t){return this.r+=t.r,this.g+=t.g,this.b+=t.b,this}addColors(t,e){return this.r=t.r+e.r,this.g=t.g+e.g,this.b=t.b+e.b,this}addScalar(t){return this.r+=t,this.g+=t,this.b+=t,this}sub(t){return this.r=Math.max(0,this.r-t.r),this.g=Math.max(0,this.g-t.g),this.b=Math.max(0,this.b-t.b),this}multiply(t){return this.r*=t.r,this.g*=t.g,this.b*=t.b,this}multiplyScalar(t){return this.r*=t,this.g*=t,this.b*=t,this}lerp(t,e){return this.r+=(t.r-this.r)*e,this.g+=(t.g-this.g)*e,this.b+=(t.b-this.b)*e,this}lerpColors(t,e,n){return this.r=t.r+(e.r-t.r)*n,this.g=t.g+(e.g-t.g)*n,this.b=t.b+(e.b-t.b)*n,this}lerpHSL(t,e){this.getHSL(ti),t.getHSL(yr);let n=Do(ti.h,yr.h,e),i=Do(ti.s,yr.s,e),r=Do(ti.l,yr.l,e);return this.setHSL(n,i,r),this}setFromVector3(t){return this.r=t.x,this.g=t.y,this.b=t.z,this}applyMatrix3(t){let e=this.r,n=this.g,i=this.b,r=t.elements;return this.r=r[0]*e+r[3]*n+r[6]*i,this.g=r[1]*e+r[4]*n+r[7]*i,this.b=r[2]*e+r[5]*n+r[8]*i,this}equals(t){return t.r===this.r&&t.g===this.g&&t.b===this.b}fromArray(t,e=0){return this.r=t[e],this.g=t[e+1],this.b=t[e+2],this}toArray(t=[],e=0){return t[e]=this.r,t[e+1]=this.g,t[e+2]=this.b,t}fromBufferAttribute(t,e){return this.r=t.getX(e),this.g=t.getY(e),this.b=t.getZ(e),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},Ye=new vt;vt.NAMES=Ih;var Ds=class s{constructor(t,e=1,n=1e3){this.isFog=!0,this.name="",this.color=new vt(t),this.near=e,this.far=n}clone(){return new s(this.color,this.near,this.far)}toJSON(){return{type:"Fog",name:this.name,color:this.color.getHex(),near:this.near,far:this.far}}},Mi=class extends Ae{constructor(){super(),this.isScene=!0,this.type="Scene",this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new Mn,this.environmentIntensity=1,this.environmentRotation=new Mn,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}copy(t,e){return super.copy(t,e),this.background=t.background!==null?t.background.clone():null,this.environment=t.environment!==null?t.environment.clone():null,this.fog=t.fog!==null?t.fog.clone():null,this.backgroundBlurriness=t.backgroundBlurriness,this.backgroundIntensity=t.backgroundIntensity,this.backgroundRotation.copy(t.backgroundRotation),this.environmentIntensity=t.environmentIntensity,this.environmentRotation.copy(t.environmentRotation),this.overrideMaterial=t.overrideMaterial!==null?t.overrideMaterial.clone():null,this.matrixAutoUpdate=t.matrixAutoUpdate,this}toJSON(t){let e=super.toJSON(t);return this.fog!==null&&(e.object.fog=this.fog.toJSON()),e.object.backgroundBlurriness=this.backgroundBlurriness,e.object.backgroundIntensity=this.backgroundIntensity,e.object.backgroundRotation=this.backgroundRotation.toArray(),e.object.environmentIntensity=this.environmentIntensity,e.object.environmentRotation=this.environmentRotation.toArray(),e}},_n=new U,On=new U,zo=new U,Bn=new U,Vi=new U,Wi=new U,Ic=new U,Go=new U,Ho=new U,Vo=new U,Wo=new ge,qo=new ge,Xo=new ge,si=class s{constructor(t=new U,e=new U,n=new U){this.a=t,this.b=e,this.c=n}static getNormal(t,e,n,i){i.subVectors(n,e),_n.subVectors(t,e),i.cross(_n);let r=i.lengthSq();return r>0?i.multiplyScalar(1/Math.sqrt(r)):i.set(0,0,0)}static getBarycoord(t,e,n,i,r){_n.subVectors(i,e),On.subVectors(n,e),zo.subVectors(t,e);let a=_n.dot(_n),o=_n.dot(On),l=_n.dot(zo),c=On.dot(On),u=On.dot(zo),f=a*c-o*o;if(f===0)return r.set(0,0,0),null;let d=1/f,h=(c*l-o*u)*d,g=(a*u-o*l)*d;return r.set(1-h-g,g,h)}static containsPoint(t,e,n,i){return this.getBarycoord(t,e,n,i,Bn)===null?!1:Bn.x>=0&&Bn.y>=0&&Bn.x+Bn.y<=1}static getInterpolation(t,e,n,i,r,a,o,l){return this.getBarycoord(t,e,n,i,Bn)===null?(l.x=0,l.y=0,"z"in l&&(l.z=0),"w"in l&&(l.w=0),null):(l.setScalar(0),l.addScaledVector(r,Bn.x),l.addScaledVector(a,Bn.y),l.addScaledVector(o,Bn.z),l)}static getInterpolatedAttribute(t,e,n,i,r,a){return Wo.setScalar(0),qo.setScalar(0),Xo.setScalar(0),Wo.fromBufferAttribute(t,e),qo.fromBufferAttribute(t,n),Xo.fromBufferAttribute(t,i),a.setScalar(0),a.addScaledVector(Wo,r.x),a.addScaledVector(qo,r.y),a.addScaledVector(Xo,r.z),a}static isFrontFacing(t,e,n,i){return _n.subVectors(n,e),On.subVectors(t,e),_n.cross(On).dot(i)<0}set(t,e,n){return this.a.copy(t),this.b.copy(e),this.c.copy(n),this}setFromPointsAndIndices(t,e,n,i){return this.a.copy(t[e]),this.b.copy(t[n]),this.c.copy(t[i]),this}setFromAttributeAndIndices(t,e,n,i){return this.a.fromBufferAttribute(t,e),this.b.fromBufferAttribute(t,n),this.c.fromBufferAttribute(t,i),this}clone(){return new this.constructor().copy(this)}copy(t){return this.a.copy(t.a),this.b.copy(t.b),this.c.copy(t.c),this}getArea(){return _n.subVectors(this.c,this.b),On.subVectors(this.a,this.b),_n.cross(On).length()*.5}getMidpoint(t){return t.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(t){return s.getNormal(this.a,this.b,this.c,t)}getPlane(t){return t.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(t,e){return s.getBarycoord(t,this.a,this.b,this.c,e)}getInterpolation(t,e,n,i,r){return s.getInterpolation(t,this.a,this.b,this.c,e,n,i,r)}containsPoint(t){return s.containsPoint(t,this.a,this.b,this.c)}isFrontFacing(t){return s.isFrontFacing(this.a,this.b,this.c,t)}intersectsBox(t){return t.intersectsTriangle(this)}closestPointToPoint(t,e){let n=this.a,i=this.b,r=this.c,a,o;Vi.subVectors(i,n),Wi.subVectors(r,n),Go.subVectors(t,n);let l=Vi.dot(Go),c=Wi.dot(Go);if(l<=0&&c<=0)return e.copy(n);Ho.subVectors(t,i);let u=Vi.dot(Ho),f=Wi.dot(Ho);if(u>=0&&f<=u)return e.copy(i);let d=l*f-u*c;if(d<=0&&l>=0&&u<=0&&l-u>0)return a=l/(l-u),e.copy(n).addScaledVector(Vi,a);Vo.subVectors(t,r);let h=Vi.dot(Vo),g=Wi.dot(Vo);if(g>=0&&h<=g)return e.copy(r);let y=h*c-l*g;if(y<=0&&c>=0&&g<=0)return o=c/(c-g),e.copy(n).addScaledVector(Wi,o);let p=u*g-h*f;if(p<=0&&f-u>=0&&h-g>=0)return Ic.subVectors(r,i),o=(f-u)/(f-u+(h-g)),e.copy(i).addScaledVector(Ic,o);let m=1/(p+y+d);return a=y*m,o=d*m,e.copy(n).addScaledVector(Vi,a).addScaledVector(Wi,o)}equals(t){return t.a.equals(this.a)&&t.b.equals(this.b)&&t.c.equals(this.c)}},Rn=class{constructor(t=new U(1/0,1/0,1/0),e=new U(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=t,this.max=e}set(t,e){return this.min.copy(t),this.max.copy(e),this}setFromArray(t){this.makeEmpty();for(let e=0,n=t.length;e<n;e+=3)this.expandByPoint(yn.fromArray(t,e));return this}setFromBufferAttribute(t){this.makeEmpty();for(let e=0,n=t.count;e<n;e++)this.expandByPoint(yn.fromBufferAttribute(t,e));return this}setFromPoints(t){this.makeEmpty();for(let e=0,n=t.length;e<n;e++)this.expandByPoint(t[e]);return this}setFromCenterAndSize(t,e){let n=yn.copy(e).multiplyScalar(.5);return this.min.copy(t).sub(n),this.max.copy(t).add(n),this}setFromObject(t,e=!1){return this.makeEmpty(),this.expandByObject(t,e)}clone(){return new this.constructor().copy(this)}copy(t){return this.min.copy(t.min),this.max.copy(t.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(t){return this.isEmpty()?t.set(0,0,0):t.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(t){return this.isEmpty()?t.set(0,0,0):t.subVectors(this.max,this.min)}expandByPoint(t){return this.min.min(t),this.max.max(t),this}expandByVector(t){return this.min.sub(t),this.max.add(t),this}expandByScalar(t){return this.min.addScalar(-t),this.max.addScalar(t),this}expandByObject(t,e=!1){t.updateWorldMatrix(!1,!1);let n=t.geometry;if(n!==void 0){let r=n.getAttribute("position");if(e===!0&&r!==void 0&&t.isInstancedMesh!==!0&&t.isBatchedMesh!==!0)for(let a=0,o=r.count;a<o;a++)t.isMesh===!0?t.getVertexPosition(a,yn):yn.fromBufferAttribute(r,a),yn.applyMatrix4(t.matrixWorld),this.expandByPoint(yn);else t.boundingBox!==void 0?(t.boundingBox===null&&t.computeBoundingBox(),vr.copy(t.boundingBox)):(n.boundingBox===null&&n.computeBoundingBox(),vr.copy(n.boundingBox)),vr.applyMatrix4(t.matrixWorld),this.union(vr)}let i=t.children;for(let r=0,a=i.length;r<a;r++)this.expandByObject(i[r],e);return this}containsPoint(t){return t.x>=this.min.x&&t.x<=this.max.x&&t.y>=this.min.y&&t.y<=this.max.y&&t.z>=this.min.z&&t.z<=this.max.z}containsBox(t){return this.min.x<=t.min.x&&t.max.x<=this.max.x&&this.min.y<=t.min.y&&t.max.y<=this.max.y&&this.min.z<=t.min.z&&t.max.z<=this.max.z}getParameter(t,e){return e.set((t.x-this.min.x)/(this.max.x-this.min.x),(t.y-this.min.y)/(this.max.y-this.min.y),(t.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(t){return t.max.x>=this.min.x&&t.min.x<=this.max.x&&t.max.y>=this.min.y&&t.min.y<=this.max.y&&t.max.z>=this.min.z&&t.min.z<=this.max.z}intersectsSphere(t){return this.clampPoint(t.center,yn),yn.distanceToSquared(t.center)<=t.radius*t.radius}intersectsPlane(t){let e,n;return t.normal.x>0?(e=t.normal.x*this.min.x,n=t.normal.x*this.max.x):(e=t.normal.x*this.max.x,n=t.normal.x*this.min.x),t.normal.y>0?(e+=t.normal.y*this.min.y,n+=t.normal.y*this.max.y):(e+=t.normal.y*this.max.y,n+=t.normal.y*this.min.y),t.normal.z>0?(e+=t.normal.z*this.min.z,n+=t.normal.z*this.max.z):(e+=t.normal.z*this.max.z,n+=t.normal.z*this.min.z),e<=-t.constant&&n>=-t.constant}intersectsTriangle(t){if(this.isEmpty())return!1;this.getCenter(Ms),Mr.subVectors(this.max,Ms),qi.subVectors(t.a,Ms),Xi.subVectors(t.b,Ms),Yi.subVectors(t.c,Ms),ei.subVectors(Xi,qi),ni.subVectors(Yi,Xi),mi.subVectors(qi,Yi);let e=[0,-ei.z,ei.y,0,-ni.z,ni.y,0,-mi.z,mi.y,ei.z,0,-ei.x,ni.z,0,-ni.x,mi.z,0,-mi.x,-ei.y,ei.x,0,-ni.y,ni.x,0,-mi.y,mi.x,0];return!Yo(e,qi,Xi,Yi,Mr)||(e=[1,0,0,0,1,0,0,0,1],!Yo(e,qi,Xi,Yi,Mr))?!1:(Sr.crossVectors(ei,ni),e=[Sr.x,Sr.y,Sr.z],Yo(e,qi,Xi,Yi,Mr))}clampPoint(t,e){return e.copy(t).clamp(this.min,this.max)}distanceToPoint(t){return this.clampPoint(t,yn).distanceTo(t)}getBoundingSphere(t){return this.isEmpty()?t.makeEmpty():(this.getCenter(t.center),t.radius=this.getSize(yn).length()*.5),t}intersect(t){return this.min.max(t.min),this.max.min(t.max),this.isEmpty()&&this.makeEmpty(),this}union(t){return this.min.min(t.min),this.max.max(t.max),this}applyMatrix4(t){return this.isEmpty()?this:(kn[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(t),kn[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(t),kn[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(t),kn[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(t),kn[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(t),kn[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(t),kn[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(t),kn[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(t),this.setFromPoints(kn),this)}translate(t){return this.min.add(t),this.max.add(t),this}equals(t){return t.min.equals(this.min)&&t.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(t){return this.min.fromArray(t.min),this.max.fromArray(t.max),this}},kn=[new U,new U,new U,new U,new U,new U,new U,new U],yn=new U,vr=new Rn,qi=new U,Xi=new U,Yi=new U,ei=new U,ni=new U,mi=new U,Ms=new U,Mr=new U,Sr=new U,gi=new U;function Yo(s,t,e,n,i){for(let r=0,a=s.length-3;r<=a;r+=3){gi.fromArray(s,r);let o=i.x*Math.abs(gi.x)+i.y*Math.abs(gi.y)+i.z*Math.abs(gi.z),l=t.dot(gi),c=e.dot(gi),u=n.dot(gi);if(Math.max(-Math.max(l,c,u),Math.min(l,c,u))>o)return!1}return!0}var Te=new U,br=new Vt,ad=0,re=class extends An{constructor(t,e,n=!1){if(super(),Array.isArray(t))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:ad++}),this.name="",this.array=t,this.itemSize=e,this.count=t!==void 0?t.length/e:0,this.normalized=n,this.usage=Th,this.updateRanges=[],this.gpuType=mn,this.version=0,this._normalizationScale=t!==void 0?Nl(t):void 0}onUploadCallback(){}set needsUpdate(t){t===!0&&this.version++}setUsage(t){return this.usage=t,this}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}copy(t){return this.name=t.name,this.array=new t.array.constructor(t.array),this.itemSize=t.itemSize,this.count=t.count,this.normalized=t.normalized,this.usage=t.usage,this.gpuType=t.gpuType,this._normalizationScale=t._normalizationScale,this}copyAt(t,e,n){t*=this.itemSize,n*=e.itemSize;for(let i=0,r=this.itemSize;i<r;i++)this.array[t+i]=e.array[n+i];return this}copyArray(t){return this.array.set(t),this}applyMatrix3(t){if(this.itemSize===2)for(let e=0,n=this.count;e<n;e++)br.fromBufferAttribute(this,e),br.applyMatrix3(t),this.setXY(e,br.x,br.y);else if(this.itemSize===3)for(let e=0,n=this.count;e<n;e++)Te.fromBufferAttribute(this,e),Te.applyMatrix3(t),this.setXYZ(e,Te.x,Te.y,Te.z);return this}applyMatrix4(t){for(let e=0,n=this.count;e<n;e++)Te.fromBufferAttribute(this,e),Te.applyMatrix4(t),this.setXYZ(e,Te.x,Te.y,Te.z);return this}applyNormalMatrix(t){for(let e=0,n=this.count;e<n;e++)Te.fromBufferAttribute(this,e),Te.applyNormalMatrix(t),this.setXYZ(e,Te.x,Te.y,Te.z);return this}transformDirection(t){for(let e=0,n=this.count;e<n;e++)Te.fromBufferAttribute(this,e),Te.transformDirection(t),this.setXYZ(e,Te.x,Te.y,Te.z);return this}set(t,e=0){return this.array.set(t,e),this}getComponent(t,e){let n=this.array[t*this.itemSize+e];return this.normalized&&(n=this._denormalize(n)),n}setComponent(t,e,n){return this.normalized&&(n=this._normalize(n)),this.array[t*this.itemSize+e]=n,this}getX(t){let e=this.array[t*this.itemSize];return this.normalized&&(e=this._denormalize(e)),e}setX(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize]=e,this}getY(t){let e=this.array[t*this.itemSize+1];return this.normalized&&(e=this._denormalize(e)),e}setY(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+1]=e,this}getZ(t){let e=this.array[t*this.itemSize+2];return this.normalized&&(e=this._denormalize(e)),e}setZ(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+2]=e,this}getW(t){let e=this.array[t*this.itemSize+3];return this.normalized&&(e=this._denormalize(e)),e}setW(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+3]=e,this}setXY(t,e,n){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),n=this._normalize(n)),this.array[t+0]=e,this.array[t+1]=n,this}setXYZ(t,e,n,i){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),n=this._normalize(n),i=this._normalize(i)),this.array[t+0]=e,this.array[t+1]=n,this.array[t+2]=i,this}setXYZW(t,e,n,i,r){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),n=this._normalize(n),i=this._normalize(i),r=this._normalize(r)),this.array[t+0]=e,this.array[t+1]=n,this.array[t+2]=i,this.array[t+3]=r,this}onUpload(t){return this.onUploadCallback=t,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let t={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return t.name=this.name,t.usage=this.usage,t.gpuType=this.gpuType,t}dispose(){this.dispatchEvent({type:"dispose"})}_denormalize(t){let e=this._normalizationScale;return e!==void 0?Math.max(t/e,-1):Ku(t,this.array)}_normalize(t){let e=this._normalizationScale;return e!==void 0?Math.round(t*e):Zu(t,this.array)}};var Ns=class extends re{constructor(t,e,n){super(new Uint16Array(t),e,n)}};var Fs=class extends re{constructor(t,e,n){super(new Uint32Array(t),e,n)}};var he=class extends re{constructor(t,e,n){super(new Float32Array(t),e,n)}},od=new Rn,Ss=new U,Ko=new U,Vn=class{constructor(t=new U,e=-1){this.isSphere=!0,this.center=t,this.radius=e}set(t,e){return this.center.copy(t),this.radius=e,this}setFromPoints(t,e){let n=this.center;e!==void 0?n.copy(e):od.setFromPoints(t).getCenter(n);let i=0;for(let r=0,a=t.length;r<a;r++)i=Math.max(i,n.distanceToSquared(t[r]));return this.radius=Math.sqrt(i),this}copy(t){return this.center.copy(t.center),this.radius=t.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(t){return t.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(t){return t.distanceTo(this.center)-this.radius}intersectsSphere(t){let e=this.radius+t.radius;return t.center.distanceToSquared(this.center)<=e*e}intersectsBox(t){return t.intersectsSphere(this)}intersectsPlane(t){return Math.abs(t.distanceToPoint(this.center))<=this.radius}clampPoint(t,e){let n=this.center.distanceToSquared(t);return e.copy(t),n>this.radius*this.radius&&(e.sub(this.center).normalize(),e.multiplyScalar(this.radius).add(this.center)),e}getBoundingBox(t){return this.isEmpty()?(t.makeEmpty(),t):(t.set(this.center,this.center),t.expandByScalar(this.radius),t)}applyMatrix4(t){return this.center.applyMatrix4(t),this.radius=this.radius*t.getMaxScaleOnAxis(),this}translate(t){return this.center.add(t),this}expandByPoint(t){if(this.isEmpty())return this.center.copy(t),this.radius=0,this;Ss.subVectors(t,this.center);let e=Ss.lengthSq();if(e>this.radius*this.radius){let n=Math.sqrt(e),i=(n-this.radius)*.5;this.center.addScaledVector(Ss,i/n),this.radius+=i}return this}union(t){return t.isEmpty()?this:this.isEmpty()?(this.copy(t),this):(this.center.equals(t.center)===!0?this.radius=Math.max(this.radius,t.radius):(Ko.subVectors(t.center,this.center).setLength(t.radius),this.expandByPoint(Ss.copy(t.center).add(Ko)),this.expandByPoint(Ss.copy(t.center).sub(Ko))),this)}equals(t){return t.center.equals(this.center)&&t.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(t){return this.radius=t.radius,this.center.fromArray(t.center),this}},ld=0,dn=new ne,Zo=new Ae,Ki=new U,an=new Rn,bs=new Rn,Ne=new U,xe=class s extends An{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:ld++}),this.uuid=sr(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(t){return Array.isArray(t)?this.index=new(qu(t)?Fs:Ns)(t,1):this.index=t,this}setIndirect(t,e=0){return this.indirect=t,this.indirectOffset=e,this}getIndirect(){return this.indirect}getAttribute(t){return this.attributes[t]}setAttribute(t,e){return this.attributes[t]=e,this}deleteAttribute(t){return delete this.attributes[t],this}hasAttribute(t){return this.attributes[t]!==void 0}addGroup(t,e,n=0){this.groups.push({start:t,count:e,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(t,e){this.drawRange.start=t,this.drawRange.count=e}applyMatrix4(t){let e=this.attributes.position;e!==void 0&&(e.applyMatrix4(t),e.needsUpdate=!0);let n=this.attributes.normal;if(n!==void 0){let r=new Bt().getNormalMatrix(t);n.applyNormalMatrix(r),n.needsUpdate=!0}let i=this.attributes.tangent;return i!==void 0&&(i.transformDirection(t),i.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this._transformed=!0,this}applyQuaternion(t){return dn.makeRotationFromQuaternion(t),this.applyMatrix4(dn),this}rotateX(t){return dn.makeRotationX(t),this.applyMatrix4(dn),this}rotateY(t){return dn.makeRotationY(t),this.applyMatrix4(dn),this}rotateZ(t){return dn.makeRotationZ(t),this.applyMatrix4(dn),this}translate(t,e,n){return dn.makeTranslation(t,e,n),this.applyMatrix4(dn),this}scale(t,e,n){return dn.makeScale(t,e,n),this.applyMatrix4(dn),this}lookAt(t){return Zo.lookAt(t),Zo.updateMatrix(),this.applyMatrix4(Zo.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(Ki).negate(),this.translate(Ki.x,Ki.y,Ki.z),this}setFromPoints(t){let e=this.getAttribute("position");if(e===void 0){let n=[];for(let i=0,r=t.length;i<r;i++){let a=t[i];n.push(a.x,a.y,a.z||0)}this.setAttribute("position",new he(n,3))}else{let n=Math.min(t.length,e.count);for(let i=0;i<n;i++){let r=t[i];e.setXYZ(i,r.x,r.y,r.z||0)}t.length>e.count&&Nt("BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),e.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new Rn);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){Ot("BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new U(-1/0,-1/0,-1/0),new U(1/0,1/0,1/0));return}if(t!==void 0){if(this.boundingBox.setFromBufferAttribute(t),e)for(let n=0,i=e.length;n<i;n++){let r=e[n];an.setFromBufferAttribute(r),this.morphTargetsRelative?(Ne.addVectors(this.boundingBox.min,an.min),this.boundingBox.expandByPoint(Ne),Ne.addVectors(this.boundingBox.max,an.max),this.boundingBox.expandByPoint(Ne)):(this.boundingBox.expandByPoint(an.min),this.boundingBox.expandByPoint(an.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&Ot('BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new Vn);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){Ot("BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new U,1/0);return}if(t){let n=this.boundingSphere.center;if(an.setFromBufferAttribute(t),e)for(let r=0,a=e.length;r<a;r++){let o=e[r];bs.setFromBufferAttribute(o),this.morphTargetsRelative?(Ne.addVectors(an.min,bs.min),an.expandByPoint(Ne),Ne.addVectors(an.max,bs.max),an.expandByPoint(Ne)):(an.expandByPoint(bs.min),an.expandByPoint(bs.max))}an.getCenter(n);let i=0;for(let r=0,a=t.count;r<a;r++)Ne.fromBufferAttribute(t,r),i=Math.max(i,n.distanceToSquared(Ne));if(e)for(let r=0,a=e.length;r<a;r++){let o=e[r],l=this.morphTargetsRelative;for(let c=0,u=o.count;c<u;c++)Ne.fromBufferAttribute(o,c),l&&(Ki.fromBufferAttribute(t,c),Ne.add(Ki)),i=Math.max(i,n.distanceToSquared(Ne))}this.boundingSphere.radius=Math.sqrt(i),isNaN(this.boundingSphere.radius)&&Ot('BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){let t=this.index,e=this.attributes;if(t===null||e.position===void 0||e.normal===void 0||e.uv===void 0){Ot("BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}let n=e.position,i=e.normal,r=e.uv,a=this.getAttribute("tangent");(a===void 0||a.count!==n.count)&&(a=new re(new Float32Array(4*n.count),4),this.setAttribute("tangent",a));let o=[],l=[],c=new Uint8Array(n.count);for(let C=0;C<n.count;C++)o[C]=new U,l[C]=new U;let u=new U,f=new U,d=new U,h=new Vt,g=new Vt,y=new Vt,p=new U,m=new U;function x(C,R,I){c[C]=c[R]=c[I]=1,u.fromBufferAttribute(n,C),f.fromBufferAttribute(n,R),d.fromBufferAttribute(n,I),h.fromBufferAttribute(r,C),g.fromBufferAttribute(r,R),y.fromBufferAttribute(r,I),f.sub(u),d.sub(u),g.sub(h),y.sub(h);let D=1/(g.x*y.y-y.x*g.y);isFinite(D)&&(p.copy(f).multiplyScalar(y.y).addScaledVector(d,-g.y).multiplyScalar(D),m.copy(d).multiplyScalar(g.x).addScaledVector(f,-y.x).multiplyScalar(D),o[C].add(p),o[R].add(p),o[I].add(p),l[C].add(m),l[R].add(m),l[I].add(m))}let M=this.groups;M.length===0&&(M=[{start:0,count:t.count}]);for(let C=0,R=M.length;C<R;++C){let I=M[C],D=I.start,B=I.count;for(let P=D,k=D+B;P<k;P+=3)x(t.getX(P+0),t.getX(P+1),t.getX(P+2))}let v=new U,T=new U,w=new U,_=new U;function S(C){w.fromBufferAttribute(i,C),_.copy(w);let R=o[C];v.copy(R),v.sub(w.multiplyScalar(w.dot(R))).normalize(),T.crossVectors(_,R);let D=T.dot(l[C])<0?-1:1;a.setXYZW(C,v.x,v.y,v.z,D)}for(let C=0,R=n.count;C<R;++C)c[C]&&S(C);this._transformed=!0}computeVertexNormals(){let t=this.index,e=this.getAttribute("position");if(e!==void 0){let n=this.getAttribute("normal");if(n===void 0||n.count!==e.count)n=new re(new Float32Array(e.count*3),3),this.setAttribute("normal",n);else for(let d=0,h=n.count;d<h;d++)n.setXYZ(d,0,0,0);let i=new U,r=new U,a=new U,o=new U,l=new U,c=new U,u=new U,f=new U;if(t)for(let d=0,h=t.count;d<h;d+=3){let g=t.getX(d+0),y=t.getX(d+1),p=t.getX(d+2);i.fromBufferAttribute(e,g),r.fromBufferAttribute(e,y),a.fromBufferAttribute(e,p),u.subVectors(a,r),f.subVectors(i,r),u.cross(f),o.fromBufferAttribute(n,g),l.fromBufferAttribute(n,y),c.fromBufferAttribute(n,p),o.add(u),l.add(u),c.add(u),n.setXYZ(g,o.x,o.y,o.z),n.setXYZ(y,l.x,l.y,l.z),n.setXYZ(p,c.x,c.y,c.z)}else for(let d=0,h=e.count;d<h;d+=3)i.fromBufferAttribute(e,d+0),r.fromBufferAttribute(e,d+1),a.fromBufferAttribute(e,d+2),u.subVectors(a,r),f.subVectors(i,r),u.cross(f),n.setXYZ(d+0,u.x,u.y,u.z),n.setXYZ(d+1,u.x,u.y,u.z),n.setXYZ(d+2,u.x,u.y,u.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){let t=this.attributes.normal;for(let e=0,n=t.count;e<n;e++)Ne.fromBufferAttribute(t,e),Ne.normalize(),t.setXYZ(e,Ne.x,Ne.y,Ne.z)}toNonIndexed(){function t(o,l){let c=o.array,u=o.itemSize,f=o.normalized,d=new c.constructor(l.length*u),h=0,g=0;for(let y=0,p=l.length;y<p;y++){o.isInterleavedBufferAttribute?h=l[y]*o.data.stride+o.offset:h=l[y]*u;for(let m=0;m<u;m++)d[g++]=c[h++]}return new re(d,u,f)}if(this.index===null)return Nt("BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;let e=new s,n=this.index.array,i=this.attributes;for(let o in i){let l=i[o],c=t(l,n);e.setAttribute(o,c)}let r=this.morphAttributes;for(let o in r){let l=[],c=r[o];for(let u=0,f=c.length;u<f;u++){let d=c[u],h=t(d,n);l.push(h)}e.morphAttributes[o]=l}e.morphTargetsRelative=this.morphTargetsRelative;let a=this.groups;for(let o=0,l=a.length;o<l;o++){let c=a[o];e.addGroup(c.start,c.count,c.materialIndex)}return e}toJSON(){let t={metadata:{version:4.7,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(t.uuid=this.uuid,t.type=this.parameters!==void 0&&this._transformed===!0?"BufferGeometry":this.type,t.name=this.name,Object.keys(this.userData).length>0&&(t.userData=this.userData),this.parameters!==void 0&&this._transformed!==!0){let l=this.parameters;for(let c in l)l[c]!==void 0&&(t[c]=l[c]);return t}t.data={attributes:{}};let e=this.index;e!==null&&(t.data.index={type:e.array.constructor.name,array:Array.prototype.slice.call(e.array)});let n=this.attributes;for(let l in n){let c=n[l];t.data.attributes[l]=c.toJSON(t.data)}let i={},r=!1;for(let l in this.morphAttributes){let c=this.morphAttributes[l],u=[];for(let f=0,d=c.length;f<d;f++){let h=c[f];u.push(h.toJSON(t.data))}u.length>0&&(i[l]=u,r=!0)}r&&(t.data.morphAttributes=i,t.data.morphTargetsRelative=this.morphTargetsRelative);let a=this.groups;a.length>0&&(t.data.groups=JSON.parse(JSON.stringify(a)));let o=this.boundingSphere;return o!==null&&(t.data.boundingSphere=o.toJSON()),t}clone(){return new this.constructor().copy(this)}copy(t){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let e={};this.name=t.name;let n=t.index;n!==null&&this.setIndex(n.clone());let i=t.attributes;for(let c in i){let u=i[c];this.setAttribute(c,u.clone(e))}let r=t.morphAttributes;for(let c in r){let u=[],f=r[c];for(let d=0,h=f.length;d<h;d++)u.push(f[d].clone(e));this.morphAttributes[c]=u}this.morphTargetsRelative=t.morphTargetsRelative;let a=t.groups;for(let c=0,u=a.length;c<u;c++){let f=a[c];this.addGroup(f.start,f.count,f.materialIndex)}let o=t.boundingBox;o!==null&&(this.boundingBox=o.clone());let l=t.boundingSphere;return l!==null&&(this.boundingSphere=l.clone()),this.drawRange.start=t.drawRange.start,this.drawRange.count=t.drawRange.count,this.userData=t.userData,this._transformed=t._transformed,this}dispose(){this.dispatchEvent({type:"dispose"})}};var $o=new U,cd=new U,hd=new Bt,vn=class{constructor(t=new U(1,0,0),e=0){this.isPlane=!0,this.normal=t,this.constant=e}set(t,e){return this.normal.copy(t),this.constant=e,this}setComponents(t,e,n,i){return this.normal.set(t,e,n),this.constant=i,this}setFromNormalAndCoplanarPoint(t,e){return this.normal.copy(t),this.constant=-e.dot(this.normal),this}setFromCoplanarPoints(t,e,n){let i=$o.subVectors(n,e).cross(cd.subVectors(t,e)).normalize();return this.setFromNormalAndCoplanarPoint(i,t),this}copy(t){return this.normal.copy(t.normal),this.constant=t.constant,this}normalize(){let t=1/this.normal.length();return this.normal.multiplyScalar(t),this.constant*=t,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(t){return this.normal.dot(t)+this.constant}distanceToSphere(t){return this.distanceToPoint(t.center)-t.radius}projectPoint(t,e){return e.copy(t).addScaledVector(this.normal,-this.distanceToPoint(t))}intersectLine(t,e,n=!0){let i=t.delta($o),r=this.normal.dot(i);if(r===0)return this.distanceToPoint(t.start)===0?e.copy(t.start):null;let a=-(t.start.dot(this.normal)+this.constant)/r;return n===!0&&(a<0||a>1)?null:e.copy(t.start).addScaledVector(i,a)}intersectsLine(t){let e=this.distanceToPoint(t.start),n=this.distanceToPoint(t.end);return e<0&&n>0||n<0&&e>0}intersectsBox(t){return t.intersectsPlane(this)}intersectsSphere(t){return t.intersectsPlane(this)}coplanarPoint(t){return t.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(t,e){let n=e||hd.getNormalMatrix(t),i=this.coplanarPoint($o).applyMatrix4(t),r=this.normal.applyMatrix3(n).normalize();return this.constant=-i.dot(r),this}translate(t){return this.constant-=t.dot(this.normal),this}equals(t){return t.normal.equals(this.normal)&&t.constant===this.constant}clone(){return new this.constructor().copy(this)}toJSON(){return{normal:this.normal.toArray(),constant:this.constant}}fromJSON(t){return this.normal.fromArray(t.normal),this.constant=t.constant,this}},ud=0,Wn=class extends An{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:ud++}),this.uuid=sr(),this.name="",this.type="Material",this.blending=cs,this.side=ci,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=fl,this.blendDst=pl,this.blendEquation=Pi,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new vt(0,0,0),this.blendAlpha=0,this.depthFunc=ts,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=yh,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=Gr,this.stencilZFail=Gr,this.stencilZPass=Gr,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(t){this._alphaTest>0!=t>0&&this.version++,this._alphaTest=t}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(t){if(t!==void 0)for(let e in t){let n=t[e];if(n===void 0){Nt(`Material: parameter '${e}' has value of undefined.`);continue}let i=this[e];if(i===void 0){Nt(`Material: '${e}' is not a property of THREE.${this.type}.`);continue}i&&i.isColor?i.set(n):i&&i.isVector2&&n&&n.isVector2||i&&i.isEuler&&n&&n.isEuler||i&&i.isVector3&&n&&n.isVector3?i.copy(n):this[e]=n}}toJSON(t){let e=t===void 0||typeof t=="string";e&&(t={textures:{},images:{}});let n={metadata:{version:4.7,type:"Material",generator:"Material.toJSON"}};n.uuid=this.uuid,n.type=this.type,n.blending=this.blending,n.side=this.side,n.shadowSide=this.shadowSide,n.vertexColors=this.vertexColors,n.opacity=this.opacity,n.transparent=this.transparent,n.blendSrc=this.blendSrc,n.blendDst=this.blendDst,n.blendEquation=this.blendEquation,n.blendSrcAlpha=this.blendSrcAlpha,n.blendDstAlpha=this.blendDstAlpha,n.blendEquationAlpha=this.blendEquationAlpha,n.blendColor=this.blendColor.getHex(),n.blendAlpha=this.blendAlpha,n.depthFunc=this.depthFunc,n.depthTest=this.depthTest,n.depthWrite=this.depthWrite,n.colorWrite=this.colorWrite,n.clipIntersection=this.clipIntersection,n.clipShadows=this.clipShadows,n.stencilWriteMask=this.stencilWriteMask,n.stencilFunc=this.stencilFunc,n.stencilRef=this.stencilRef,n.stencilFuncMask=this.stencilFuncMask,n.stencilFail=this.stencilFail,n.stencilZFail=this.stencilZFail,n.stencilZPass=this.stencilZPass,n.stencilWrite=this.stencilWrite,n.polygonOffset=this.polygonOffset,n.polygonOffsetFactor=this.polygonOffsetFactor,n.polygonOffsetUnits=this.polygonOffsetUnits,n.dithering=this.dithering,n.alphaTest=this.alphaTest,n.alphaHash=this.alphaHash,n.alphaToCoverage=this.alphaToCoverage,n.premultipliedAlpha=this.premultipliedAlpha,n.forceSinglePass=this.forceSinglePass,n.allowOverride=this.allowOverride,n.visible=this.visible,n.toneMapped=this.toneMapped,n.name=this.name,this.color&&this.color.isColor&&(n.color=this.color.getHex()),this.roughness!==void 0&&(n.roughness=this.roughness),this.metalness!==void 0&&(n.metalness=this.metalness),this.sheen!==void 0&&(n.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(n.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(n.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(n.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&(n.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(n.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(n.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(n.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(n.shininess=this.shininess),this.clearcoat!==void 0&&(n.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(n.clearcoatRoughness=this.clearcoatRoughness),this.diffuseRoughness!==void 0&&(n.diffuseRoughness=this.diffuseRoughness),this.diffuseRoughnessMap&&this.diffuseRoughnessMap.isTexture&&(n.diffuseRoughnessMap=this.diffuseRoughnessMap.toJSON(t).uuid),this.clearcoatMap&&this.clearcoatMap.isTexture&&(n.clearcoatMap=this.clearcoatMap.toJSON(t).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(n.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(t).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(n.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(t).uuid,n.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.sheenColorMap&&this.sheenColorMap.isTexture&&(n.sheenColorMap=this.sheenColorMap.toJSON(t).uuid),this.sheenRoughnessMap&&this.sheenRoughnessMap.isTexture&&(n.sheenRoughnessMap=this.sheenRoughnessMap.toJSON(t).uuid),this.dispersion!==void 0&&(n.dispersion=this.dispersion),this.retroreflectivity!==void 0&&(n.retroreflectivity=this.retroreflectivity),this.iridescence!==void 0&&(n.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(n.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessMinimum!==void 0&&(n.iridescenceThicknessMinimum=this.iridescenceThicknessMinimum),this.iridescenceThicknessMaximum!==void 0&&(n.iridescenceThicknessMaximum=this.iridescenceThicknessMaximum),this.iridescenceMap&&this.iridescenceMap.isTexture&&(n.iridescenceMap=this.iridescenceMap.toJSON(t).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(n.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(t).uuid),this.anisotropy!==void 0&&(n.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(n.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(n.anisotropyMap=this.anisotropyMap.toJSON(t).uuid),this.map&&this.map.isTexture&&(n.map=this.map.toJSON(t).uuid),this.matcap&&this.matcap.isTexture&&(n.matcap=this.matcap.toJSON(t).uuid),this.alphaMap&&this.alphaMap.isTexture&&(n.alphaMap=this.alphaMap.toJSON(t).uuid),this.lightMap&&this.lightMap.isTexture&&(n.lightMap=this.lightMap.toJSON(t).uuid,n.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(n.aoMap=this.aoMap.toJSON(t).uuid,n.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(n.bumpMap=this.bumpMap.toJSON(t).uuid,n.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(n.normalMap=this.normalMap.toJSON(t).uuid,n.normalMapType=this.normalMapType,n.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(n.displacementMap=this.displacementMap.toJSON(t).uuid,n.displacementScale=this.displacementScale,n.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(n.roughnessMap=this.roughnessMap.toJSON(t).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(n.metalnessMap=this.metalnessMap.toJSON(t).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(n.emissiveMap=this.emissiveMap.toJSON(t).uuid),this.specularMap&&this.specularMap.isTexture&&(n.specularMap=this.specularMap.toJSON(t).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(n.specularIntensityMap=this.specularIntensityMap.toJSON(t).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(n.specularColorMap=this.specularColorMap.toJSON(t).uuid),this.envMap&&this.envMap.isTexture&&(n.envMap=this.envMap.toJSON(t).uuid,this.combine!==void 0&&(n.combine=this.combine)),this.envMapRotation!==void 0&&(n.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(n.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(n.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(n.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(n.gradientMap=this.gradientMap.toJSON(t).uuid),this.transmission!==void 0&&(n.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(n.transmissionMap=this.transmissionMap.toJSON(t).uuid),this.thickness!==void 0&&(n.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(n.thicknessMap=this.thicknessMap.toJSON(t).uuid),this.attenuationDistance!==void 0&&(n.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(n.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(n.size=this.size),this.sizeAttenuation!==void 0&&(n.sizeAttenuation=this.sizeAttenuation),Array.isArray(this.clippingPlanes)&&this.clippingPlanes.length>0&&(n.clippingPlanes=this.clippingPlanes.map(r=>r.toJSON())),this.rotation!==void 0&&(n.rotation=this.rotation),this.depthPacking!==void 0&&(n.depthPacking=this.depthPacking),this.linewidth!==void 0&&(n.linewidth=this.linewidth),this.linecap!==void 0&&(n.linecap=this.linecap),this.linejoin!==void 0&&(n.linejoin=this.linejoin),this.dashSize!==void 0&&(n.dashSize=this.dashSize),this.gapSize!==void 0&&(n.gapSize=this.gapSize),this.scale!==void 0&&(n.scale=this.scale),this.wireframe!==void 0&&(n.wireframe=this.wireframe),this.wireframeLinewidth!==void 0&&(n.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!==void 0&&(n.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!==void 0&&(n.wireframeLinejoin=this.wireframeLinejoin),this.flatShading!==void 0&&(n.flatShading=this.flatShading),this.fog!==void 0&&(n.fog=this.fog),Object.keys(this.userData).length>0&&(n.userData=this.userData);function i(r){let a=[];for(let o in r){let l=r[o];delete l.metadata,a.push(l)}return a}if(e){let r=i(t.textures),a=i(t.images);r.length>0&&(n.textures=r),a.length>0&&(n.images=a)}return n}fromJSON(t,e){if(t.uuid!==void 0&&(this.uuid=t.uuid),t.name!==void 0&&(this.name=t.name),t.color!==void 0&&this.color!==void 0&&this.color.setHex(t.color),t.roughness!==void 0&&(this.roughness=t.roughness),t.metalness!==void 0&&(this.metalness=t.metalness),t.sheen!==void 0&&(this.sheen=t.sheen),t.sheenColor!==void 0&&(this.sheenColor=new vt().setHex(t.sheenColor)),t.sheenRoughness!==void 0&&(this.sheenRoughness=t.sheenRoughness),t.emissive!==void 0&&this.emissive!==void 0&&this.emissive.setHex(t.emissive),t.specular!==void 0&&this.specular!==void 0&&this.specular.setHex(t.specular),t.specularIntensity!==void 0&&(this.specularIntensity=t.specularIntensity),t.specularColor!==void 0&&this.specularColor!==void 0&&this.specularColor.setHex(t.specularColor),t.shininess!==void 0&&(this.shininess=t.shininess),t.clearcoat!==void 0&&(this.clearcoat=t.clearcoat),t.clearcoatRoughness!==void 0&&(this.clearcoatRoughness=t.clearcoatRoughness),t.diffuseRoughness!==void 0&&(this.diffuseRoughness=t.diffuseRoughness),t.dispersion!==void 0&&(this.dispersion=t.dispersion),t.retroreflectivity!==void 0&&(this.retroreflectivity=t.retroreflectivity),t.iridescence!==void 0&&(this.iridescence=t.iridescence),t.iridescenceIOR!==void 0&&(this.iridescenceIOR=t.iridescenceIOR),t.iridescenceThicknessMinimum!==void 0&&(this.iridescenceThicknessMinimum=t.iridescenceThicknessMinimum),t.iridescenceThicknessMaximum!==void 0&&(this.iridescenceThicknessMaximum=t.iridescenceThicknessMaximum),t.iridescenceThicknessRange!==void 0&&(this.iridescenceThicknessMinimum=t.iridescenceThicknessRange[0],this.iridescenceThicknessMaximum=t.iridescenceThicknessRange[1]),t.transmission!==void 0&&(this.transmission=t.transmission),t.thickness!==void 0&&(this.thickness=t.thickness),t.attenuationDistance!==void 0&&(this.attenuationDistance=t.attenuationDistance),t.attenuationColor!==void 0&&this.attenuationColor!==void 0&&this.attenuationColor.setHex(t.attenuationColor),t.anisotropy!==void 0&&(this.anisotropy=t.anisotropy),t.anisotropyRotation!==void 0&&(this.anisotropyRotation=t.anisotropyRotation),t.fog!==void 0&&(this.fog=t.fog),t.flatShading!==void 0&&(this.flatShading=t.flatShading),t.blending!==void 0&&(this.blending=t.blending),t.combine!==void 0&&(this.combine=t.combine),t.side!==void 0&&(this.side=t.side),t.shadowSide!==void 0&&(this.shadowSide=t.shadowSide),t.opacity!==void 0&&(this.opacity=t.opacity),t.transparent!==void 0&&(this.transparent=t.transparent),t.alphaTest!==void 0&&(this.alphaTest=t.alphaTest),t.alphaHash!==void 0&&(this.alphaHash=t.alphaHash),t.depthFunc!==void 0&&(this.depthFunc=t.depthFunc),t.depthTest!==void 0&&(this.depthTest=t.depthTest),t.depthWrite!==void 0&&(this.depthWrite=t.depthWrite),t.colorWrite!==void 0&&(this.colorWrite=t.colorWrite),t.clippingPlanes!==void 0&&(this.clippingPlanes=t.clippingPlanes.map(n=>new vn().fromJSON(n))),t.clipIntersection!==void 0&&(this.clipIntersection=t.clipIntersection),t.clipShadows!==void 0&&(this.clipShadows=t.clipShadows),t.depthPacking!==void 0&&(this.depthPacking=t.depthPacking),t.blendSrc!==void 0&&(this.blendSrc=t.blendSrc),t.blendDst!==void 0&&(this.blendDst=t.blendDst),t.blendEquation!==void 0&&(this.blendEquation=t.blendEquation),t.blendSrcAlpha!==void 0&&(this.blendSrcAlpha=t.blendSrcAlpha),t.blendDstAlpha!==void 0&&(this.blendDstAlpha=t.blendDstAlpha),t.blendEquationAlpha!==void 0&&(this.blendEquationAlpha=t.blendEquationAlpha),t.blendColor!==void 0&&this.blendColor!==void 0&&this.blendColor.setHex(t.blendColor),t.blendAlpha!==void 0&&(this.blendAlpha=t.blendAlpha),t.stencilWriteMask!==void 0&&(this.stencilWriteMask=t.stencilWriteMask),t.stencilFunc!==void 0&&(this.stencilFunc=t.stencilFunc),t.stencilRef!==void 0&&(this.stencilRef=t.stencilRef),t.stencilFuncMask!==void 0&&(this.stencilFuncMask=t.stencilFuncMask),t.stencilFail!==void 0&&(this.stencilFail=t.stencilFail),t.stencilZFail!==void 0&&(this.stencilZFail=t.stencilZFail),t.stencilZPass!==void 0&&(this.stencilZPass=t.stencilZPass),t.stencilWrite!==void 0&&(this.stencilWrite=t.stencilWrite),t.wireframe!==void 0&&(this.wireframe=t.wireframe),t.wireframeLinewidth!==void 0&&(this.wireframeLinewidth=t.wireframeLinewidth),t.wireframeLinecap!==void 0&&(this.wireframeLinecap=t.wireframeLinecap),t.wireframeLinejoin!==void 0&&(this.wireframeLinejoin=t.wireframeLinejoin),t.rotation!==void 0&&(this.rotation=t.rotation),t.linewidth!==void 0&&(this.linewidth=t.linewidth),t.linecap!==void 0&&(this.linecap=t.linecap),t.linejoin!==void 0&&(this.linejoin=t.linejoin),t.dashSize!==void 0&&(this.dashSize=t.dashSize),t.gapSize!==void 0&&(this.gapSize=t.gapSize),t.scale!==void 0&&(this.scale=t.scale),t.polygonOffset!==void 0&&(this.polygonOffset=t.polygonOffset),t.polygonOffsetFactor!==void 0&&(this.polygonOffsetFactor=t.polygonOffsetFactor),t.polygonOffsetUnits!==void 0&&(this.polygonOffsetUnits=t.polygonOffsetUnits),t.dithering!==void 0&&(this.dithering=t.dithering),t.alphaToCoverage!==void 0&&(this.alphaToCoverage=t.alphaToCoverage),t.premultipliedAlpha!==void 0&&(this.premultipliedAlpha=t.premultipliedAlpha),t.forceSinglePass!==void 0&&(this.forceSinglePass=t.forceSinglePass),t.allowOverride!==void 0&&(this.allowOverride=t.allowOverride),t.visible!==void 0&&(this.visible=t.visible),t.toneMapped!==void 0&&(this.toneMapped=t.toneMapped),t.userData!==void 0&&(this.userData=t.userData),t.vertexColors!==void 0&&(typeof t.vertexColors=="number"?this.vertexColors=t.vertexColors>0:this.vertexColors=t.vertexColors),t.size!==void 0&&(this.size=t.size),t.sizeAttenuation!==void 0&&(this.sizeAttenuation=t.sizeAttenuation),t.map!==void 0&&(this.map=e[t.map]||null),t.matcap!==void 0&&(this.matcap=e[t.matcap]||null),t.alphaMap!==void 0&&(this.alphaMap=e[t.alphaMap]||null),t.bumpMap!==void 0&&(this.bumpMap=e[t.bumpMap]||null),t.bumpScale!==void 0&&(this.bumpScale=t.bumpScale),t.normalMap!==void 0&&(this.normalMap=e[t.normalMap]||null),t.normalMapType!==void 0&&(this.normalMapType=t.normalMapType),t.normalScale!==void 0){let n=t.normalScale;Array.isArray(n)===!1&&(n=[n,n]),this.normalScale=new Vt().fromArray(n)}return t.displacementMap!==void 0&&(this.displacementMap=e[t.displacementMap]||null),t.displacementScale!==void 0&&(this.displacementScale=t.displacementScale),t.displacementBias!==void 0&&(this.displacementBias=t.displacementBias),t.roughnessMap!==void 0&&(this.roughnessMap=e[t.roughnessMap]||null),t.metalnessMap!==void 0&&(this.metalnessMap=e[t.metalnessMap]||null),t.emissiveMap!==void 0&&(this.emissiveMap=e[t.emissiveMap]||null),t.emissiveIntensity!==void 0&&(this.emissiveIntensity=t.emissiveIntensity),t.specularMap!==void 0&&(this.specularMap=e[t.specularMap]||null),t.specularIntensityMap!==void 0&&(this.specularIntensityMap=e[t.specularIntensityMap]||null),t.specularColorMap!==void 0&&(this.specularColorMap=e[t.specularColorMap]||null),t.envMap!==void 0&&(this.envMap=e[t.envMap]||null),t.envMapRotation!==void 0&&this.envMapRotation.fromArray(t.envMapRotation),t.envMapIntensity!==void 0&&(this.envMapIntensity=t.envMapIntensity),t.reflectivity!==void 0&&(this.reflectivity=t.reflectivity),t.refractionRatio!==void 0&&(this.refractionRatio=t.refractionRatio),t.lightMap!==void 0&&(this.lightMap=e[t.lightMap]||null),t.lightMapIntensity!==void 0&&(this.lightMapIntensity=t.lightMapIntensity),t.aoMap!==void 0&&(this.aoMap=e[t.aoMap]||null),t.aoMapIntensity!==void 0&&(this.aoMapIntensity=t.aoMapIntensity),t.gradientMap!==void 0&&(this.gradientMap=e[t.gradientMap]||null),t.clearcoatMap!==void 0&&(this.clearcoatMap=e[t.clearcoatMap]||null),t.clearcoatRoughnessMap!==void 0&&(this.clearcoatRoughnessMap=e[t.clearcoatRoughnessMap]||null),t.clearcoatNormalMap!==void 0&&(this.clearcoatNormalMap=e[t.clearcoatNormalMap]||null),t.clearcoatNormalScale!==void 0&&(this.clearcoatNormalScale=new Vt().fromArray(t.clearcoatNormalScale)),t.diffuseRoughnessMap!==void 0&&(this.diffuseRoughnessMap=e[t.diffuseRoughnessMap]||null),t.iridescenceMap!==void 0&&(this.iridescenceMap=e[t.iridescenceMap]||null),t.iridescenceThicknessMap!==void 0&&(this.iridescenceThicknessMap=e[t.iridescenceThicknessMap]||null),t.transmissionMap!==void 0&&(this.transmissionMap=e[t.transmissionMap]||null),t.thicknessMap!==void 0&&(this.thicknessMap=e[t.thicknessMap]||null),t.anisotropyMap!==void 0&&(this.anisotropyMap=e[t.anisotropyMap]||null),t.sheenColorMap!==void 0&&(this.sheenColorMap=e[t.sheenColorMap]||null),t.sheenRoughnessMap!==void 0&&(this.sheenRoughnessMap=e[t.sheenRoughnessMap]||null),this}clone(){return new this.constructor().copy(this)}copy(t){this.name=t.name,this.blending=t.blending,this.side=t.side,this.vertexColors=t.vertexColors,this.opacity=t.opacity,this.transparent=t.transparent,this.blendSrc=t.blendSrc,this.blendDst=t.blendDst,this.blendEquation=t.blendEquation,this.blendSrcAlpha=t.blendSrcAlpha,this.blendDstAlpha=t.blendDstAlpha,this.blendEquationAlpha=t.blendEquationAlpha,this.blendColor.copy(t.blendColor),this.blendAlpha=t.blendAlpha,this.depthFunc=t.depthFunc,this.depthTest=t.depthTest,this.depthWrite=t.depthWrite,this.stencilWriteMask=t.stencilWriteMask,this.stencilFunc=t.stencilFunc,this.stencilRef=t.stencilRef,this.stencilFuncMask=t.stencilFuncMask,this.stencilFail=t.stencilFail,this.stencilZFail=t.stencilZFail,this.stencilZPass=t.stencilZPass,this.stencilWrite=t.stencilWrite;let e=t.clippingPlanes,n=null;if(e!==null){let i=e.length;n=new Array(i);for(let r=0;r!==i;++r)n[r]=e[r].clone()}return this.clippingPlanes=n,this.clipIntersection=t.clipIntersection,this.clipShadows=t.clipShadows,this.shadowSide=t.shadowSide,this.colorWrite=t.colorWrite,this.precision=t.precision,this.polygonOffset=t.polygonOffset,this.polygonOffsetFactor=t.polygonOffsetFactor,this.polygonOffsetUnits=t.polygonOffsetUnits,this.dithering=t.dithering,this.alphaTest=t.alphaTest,this.alphaHash=t.alphaHash,this.alphaToCoverage=t.alphaToCoverage,this.premultipliedAlpha=t.premultipliedAlpha,this.forceSinglePass=t.forceSinglePass,this.allowOverride=t.allowOverride,this.visible=t.visible,this.toneMapped=t.toneMapped,this.userData=JSON.parse(JSON.stringify(t.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(t){t===!0&&this.version++}};var zn=new U,Jo=new U,wr=new U,Tr=new U,Us=class{constructor(t=new U,e=new U(0,0,-1)){this.origin=t,this.direction=e}set(t,e){return this.origin.copy(t),this.direction.copy(e),this}copy(t){return this.origin.copy(t.origin),this.direction.copy(t.direction),this}at(t,e){return e.copy(this.origin).addScaledVector(this.direction,t)}lookAt(t){return this.direction.copy(t).sub(this.origin).normalize(),this}recast(t){return this.origin.copy(this.at(t,zn)),this}closestPointToPoint(t,e){e.subVectors(t,this.origin);let n=e.dot(this.direction);return n<0?e.copy(this.origin):e.copy(this.origin).addScaledVector(this.direction,n)}distanceToPoint(t){return Math.sqrt(this.distanceSqToPoint(t))}distanceSqToPoint(t){let e=zn.subVectors(t,this.origin).dot(this.direction);return e<0?this.origin.distanceToSquared(t):(zn.copy(this.origin).addScaledVector(this.direction,e),zn.distanceToSquared(t))}distanceSqToSegment(t,e,n,i){Jo.copy(t).add(e).multiplyScalar(.5),wr.copy(e).sub(t).normalize(),Tr.copy(this.origin).sub(Jo);let r=t.distanceTo(e)*.5,a=-this.direction.dot(wr),o=Tr.dot(this.direction),l=-Tr.dot(wr),c=Tr.lengthSq(),u=Math.abs(1-a*a),f,d,h,g;if(u>0)if(f=a*l-o,d=a*o-l,g=r*u,f>=0)if(d>=-g)if(d<=g){let y=1/u;f*=y,d*=y,h=f*(f+a*d+2*o)+d*(a*f+d+2*l)+c}else d=r,f=Math.max(0,-(a*d+o)),h=-f*f+d*(d+2*l)+c;else d=-r,f=Math.max(0,-(a*d+o)),h=-f*f+d*(d+2*l)+c;else d<=-g?(f=Math.max(0,-(-a*r+o)),d=f>0?-r:Math.min(Math.max(-r,-l),r),h=-f*f+d*(d+2*l)+c):d<=g?(f=0,d=Math.min(Math.max(-r,-l),r),h=d*(d+2*l)+c):(f=Math.max(0,-(a*r+o)),d=f>0?r:Math.min(Math.max(-r,-l),r),h=-f*f+d*(d+2*l)+c);else d=a>0?-r:r,f=Math.max(0,-(a*d+o)),h=-f*f+d*(d+2*l)+c;return n&&n.copy(this.origin).addScaledVector(this.direction,f),i&&i.copy(Jo).addScaledVector(wr,d),h}intersectSphere(t,e){if(t.radius<0)return null;zn.subVectors(t.center,this.origin);let n=zn.dot(this.direction),i=zn.dot(zn)-n*n,r=t.radius*t.radius;if(i>r)return null;let a=Math.sqrt(r-i),o=n-a,l=n+a;return l<0?null:o<0?this.at(l,e):this.at(o,e)}intersectsSphere(t){return t.radius<0?!1:this.distanceSqToPoint(t.center)<=t.radius*t.radius}distanceToPlane(t){let e=t.normal.dot(this.direction);if(e===0)return t.distanceToPoint(this.origin)===0?0:null;let n=-(this.origin.dot(t.normal)+t.constant)/e;return n>=0?n:null}intersectPlane(t,e){let n=this.distanceToPlane(t);return n===null?null:this.at(n,e)}intersectsPlane(t){let e=t.distanceToPoint(this.origin);return e===0||t.normal.dot(this.direction)*e<0}intersectBox(t,e){let n,i,r,a,o,l,c=1/this.direction.x,u=1/this.direction.y,f=1/this.direction.z,d=this.origin;return c>=0?(n=(t.min.x-d.x)*c,i=(t.max.x-d.x)*c):(n=(t.max.x-d.x)*c,i=(t.min.x-d.x)*c),u>=0?(r=(t.min.y-d.y)*u,a=(t.max.y-d.y)*u):(r=(t.max.y-d.y)*u,a=(t.min.y-d.y)*u),n>a||r>i||((r>n||isNaN(n))&&(n=r),(a<i||isNaN(i))&&(i=a),f>=0?(o=(t.min.z-d.z)*f,l=(t.max.z-d.z)*f):(o=(t.max.z-d.z)*f,l=(t.min.z-d.z)*f),n>l||o>i)||((o>n||n!==n)&&(n=o),(l<i||i!==i)&&(i=l),i<0)?null:this.at(n>=0?n:i,e)}intersectsBox(t){return this.intersectBox(t,zn)!==null}intersectTriangle(t,e,n,i,r){let a=this.origin,o=this.direction,l=o.x,c=o.y,u=o.z,f=t.x-a.x,d=t.y-a.y,h=t.z-a.z,g=e.x-a.x,y=e.y-a.y,p=e.z-a.z,m=n.x-a.x,x=n.y-a.y,M=n.z-a.z,v=Math.abs(l),T=Math.abs(c),w=Math.abs(u),_,S,C,R,I,D,B,P,k,q,O,j;if(v>=T&&v>=w?(C=l,D=f,k=g,j=m,l>=0?(_=c,S=u,R=d,I=h,B=y,P=p,q=x,O=M):(_=u,S=c,R=h,I=d,B=p,P=y,q=M,O=x)):T>=w?(C=c,D=d,k=y,j=x,c>=0?(_=u,S=l,R=h,I=f,B=p,P=g,q=M,O=m):(_=l,S=u,R=f,I=h,B=g,P=p,q=m,O=M)):(C=u,D=h,k=p,j=M,u>=0?(_=l,S=c,R=f,I=d,B=g,P=y,q=m,O=x):(_=c,S=l,R=d,I=f,B=y,P=g,q=x,O=m)),C===0)return null;let H=_/C,$=S/C,tt=1/C,mt=R-H*D,wt=I-$*D,Q=B-H*k,ct=P-$*k,yt=q-H*j,At=O-$*j,lt=yt*ct-At*Q,Rt=mt*At-wt*yt,te=Q*wt-ct*mt;if(i){if(lt<0||Rt<0||te<0)return null}else if((lt<0||Rt<0||te<0)&&(lt>0||Rt>0||te>0))return null;let Ct=lt+Rt+te;if(Ct===0)return null;let $t=tt*(lt*D+Rt*k+te*j);return(Ct>0?$t<0:$t>0)?null:this.at($t/Ct,r)}applyMatrix4(t){return this.origin.applyMatrix4(t),this.direction.transformDirection(t),this}equals(t){return t.origin.equals(this.origin)&&t.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}},Cn=class extends Wn{constructor(t){super(),this.isMeshBasicMaterial=!0,this.type="MeshBasicMaterial",this.color=new vt(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new Mn,this.combine=ml,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.specularMap=t.specularMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.combine=t.combine,this.reflectivity=t.reflectivity,this.refractionRatio=t.refractionRatio,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.fog=t.fog,this}},Lc=new ne,xi=new Us,Er=new Vn,Dc=new U,Ar=new U,Rr=new U,Cr=new U,Qo=new U,Pr=new U,Nc=new U,Ir=new U,Ft=class extends Ae{constructor(t=new xe,e=new Cn){super(),this.isMesh=!0,this.type="Mesh",this.geometry=t,this.material=e,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.count=1,this.updateMorphTargets()}copy(t,e){return super.copy(t,e),t.morphTargetInfluences!==void 0?this.morphTargetInfluences=t.morphTargetInfluences.slice():this.morphTargetInfluences=void 0,t.morphTargetDictionary!==void 0?this.morphTargetDictionary=Object.assign({},t.morphTargetDictionary):this.morphTargetDictionary=void 0,this.material=Array.isArray(t.material)?t.material.slice():t.material,this.geometry=t.geometry,this}updateMorphTargets(){let e=this.geometry.morphAttributes,n=Object.keys(e);if(n.length>0){let i=e[n[0]];if(i!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,a=i.length;r<a;r++){let o=i[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[o]=r}}}}getVertexPosition(t,e){let n=this.geometry,i=n.attributes.position,r=n.morphAttributes.position,a=n.morphTargetsRelative;e.fromBufferAttribute(i,t);let o=this.morphTargetInfluences;if(r&&o){Pr.set(0,0,0);for(let l=0,c=r.length;l<c;l++){let u=o[l],f=r[l];u!==0&&(Qo.fromBufferAttribute(f,t),a?Pr.addScaledVector(Qo,u):Pr.addScaledVector(Qo.sub(e),u))}e.add(Pr)}return e}intersectsFrustum(t){return t.intersectsObject(this)}raycast(t,e){let n=this.geometry,i=this.material,r=this.matrixWorld;i!==void 0&&(n.boundingSphere===null&&n.computeBoundingSphere(),Er.copy(n.boundingSphere),Er.applyMatrix4(r),xi.copy(t.ray).recast(t.near),!(Er.containsPoint(xi.origin)===!1&&(xi.intersectSphere(Er,Dc)===null||xi.origin.distanceToSquared(Dc)>(t.far-t.near)**2))&&(Lc.copy(r).invert(),xi.copy(t.ray).applyMatrix4(Lc),!(n.boundingBox!==null&&xi.intersectsBox(n.boundingBox)===!1)&&this._computeIntersections(t,e,xi)))}_computeIntersections(t,e,n){let i,r=this.geometry,a=this.material,o=r.index,l=r.attributes.position,c=r.attributes.uv,u=r.attributes.uv1,f=r.attributes.normal,d=r.groups,h=r.drawRange;if(o!==null)if(Array.isArray(a))for(let g=0,y=d.length;g<y;g++){let p=d[g],m=a[p.materialIndex],x=Math.max(p.start,h.start),M=Math.min(o.count,Math.min(p.start+p.count,h.start+h.count));for(let v=x,T=M;v<T;v+=3){let w=o.getX(v),_=o.getX(v+1),S=o.getX(v+2);i=Lr(this,m,t,n,c,u,f,w,_,S),i&&(i.faceIndex=Math.floor(v/3),i.face.materialIndex=p.materialIndex,e.push(i))}}else{let g=Math.max(0,h.start),y=Math.min(o.count,h.start+h.count);for(let p=g,m=y;p<m;p+=3){let x=o.getX(p),M=o.getX(p+1),v=o.getX(p+2);i=Lr(this,a,t,n,c,u,f,x,M,v),i&&(i.faceIndex=Math.floor(p/3),e.push(i))}}else if(l!==void 0)if(Array.isArray(a))for(let g=0,y=d.length;g<y;g++){let p=d[g],m=a[p.materialIndex],x=Math.max(p.start,h.start),M=Math.min(l.count,Math.min(p.start+p.count,h.start+h.count));for(let v=x,T=M;v<T;v+=3){let w=v,_=v+1,S=v+2;i=Lr(this,m,t,n,c,u,f,w,_,S),i&&(i.faceIndex=Math.floor(v/3),i.face.materialIndex=p.materialIndex,e.push(i))}}else{let g=Math.max(0,h.start),y=Math.min(l.count,h.start+h.count);for(let p=g,m=y;p<m;p+=3){let x=p,M=p+1,v=p+2;i=Lr(this,a,t,n,c,u,f,x,M,v),i&&(i.faceIndex=Math.floor(p/3),e.push(i))}}}};function dd(s,t,e,n,i,r,a,o){let l;if(t.side===He?l=n.intersectTriangle(a,r,i,!0,o):l=n.intersectTriangle(i,r,a,t.side===ci,o),l===null)return null;Ir.copy(o),Ir.applyMatrix4(s.matrixWorld);let c=e.ray.origin.distanceTo(Ir);return c<e.near||c>e.far?null:{distance:c,point:Ir.clone(),object:s}}function Lr(s,t,e,n,i,r,a,o,l,c){s.getVertexPosition(o,Ar),s.getVertexPosition(l,Rr),s.getVertexPosition(c,Cr);let u=dd(s,t,e,n,Ar,Rr,Cr,Nc);if(u){let f=new U;si.getBarycoord(Nc,Ar,Rr,Cr,f),i&&(u.uv=si.getInterpolatedAttribute(i,o,l,c,f,new Vt)),r&&(u.uv1=si.getInterpolatedAttribute(r,o,l,c,f,new Vt)),a&&(u.normal=si.getInterpolatedAttribute(a,o,l,c,f,new U),u.normal.dot(n.direction)>0&&u.normal.multiplyScalar(-1));let d={a:o,b:l,c,normal:new U,materialIndex:0};si.getNormal(Ar,Rr,Cr,d.normal),u.face=d,u.barycoord=f}return u}var Os=class extends Ge{constructor(t=null,e=1,n=1,i,r,a,o,l,c=Fe,u=Fe,f,d){super(null,a,o,l,c,u,i,r,f,d),this.isDataTexture=!0,this.image={data:t,width:e,height:n},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}};var Bs=class extends re{constructor(t,e,n,i=1){super(t,e,n),this.isInstancedBufferAttribute=!0,this.meshPerAttribute=i}copy(t){return super.copy(t),this.meshPerAttribute=t.meshPerAttribute,this}toJSON(){let t=super.toJSON();return t.meshPerAttribute=this.meshPerAttribute,t.isInstancedBufferAttribute=!0,t}},Zi=new ne,Fc=new ne,Dr=[],Uc=new Rn,fd=new ne,ws=new Ft,Ts=new Vn,qn=class extends Ft{constructor(t,e,n){super(t,e),this.isInstancedMesh=!0,this.instanceMatrix=new Bs(new Float32Array(n*16),16),this.instanceColor=null,this.morphTexture=null,this.count=n,this.boundingBox=null,this.boundingSphere=null;for(let i=0;i<n;i++)this.setMatrixAt(i,fd)}computeBoundingBox(){let t=this.geometry,e=this.count;this.boundingBox===null&&(this.boundingBox=new Rn),t.boundingBox===null&&t.computeBoundingBox(),this.boundingBox.makeEmpty();for(let n=0;n<e;n++)this.getMatrixAt(n,Zi),Uc.copy(t.boundingBox).applyMatrix4(Zi),this.boundingBox.union(Uc)}computeBoundingSphere(){let t=this.geometry,e=this.count;this.boundingSphere===null&&(this.boundingSphere=new Vn),t.boundingSphere===null&&t.computeBoundingSphere(),this.boundingSphere.makeEmpty();for(let n=0;n<e;n++)this.getMatrixAt(n,Zi),Ts.copy(t.boundingSphere).applyMatrix4(Zi),this.boundingSphere.union(Ts)}copy(t,e){return super.copy(t,e),this.instanceMatrix.copy(t.instanceMatrix),this.morphTexture=t.morphTexture!==null?t.morphTexture.clone():null,this.instanceColor=t.instanceColor!==null?t.instanceColor.clone():null,this.count=t.count,this.boundingBox=t.boundingBox!==null?t.boundingBox.clone():null,this.boundingSphere=t.boundingSphere!==null?t.boundingSphere.clone():null,this}getColorAt(t,e){return this.instanceColor===null?e.setRGB(1,1,1):e.fromArray(this.instanceColor.array,t*3)}getMatrixAt(t,e){return e.fromArray(this.instanceMatrix.array,t*16)}getMorphAt(t,e){let n=e.morphTargetInfluences,i=this.morphTexture.source.data.data,r=n.length+1,a=t*r+1;for(let o=0;o<n.length;o++)n[o]=i[a+o]}raycast(t,e){let n=this.matrixWorld,i=this.count;if(ws.geometry=this.geometry,ws.material=this.material,ws.material!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),Ts.copy(this.boundingSphere),Ts.applyMatrix4(n),t.ray.intersectsSphere(Ts)!==!1))for(let r=0;r<i;r++){this.getMatrixAt(r,Zi),Fc.multiplyMatrices(n,Zi),ws.matrixWorld=Fc,ws.raycast(t,Dr);for(let a=0,o=Dr.length;a<o;a++){let l=Dr[a];l.instanceId=r,l.object=this,e.push(l)}Dr.length=0}}setColorAt(t,e){return this.instanceColor===null&&(this.instanceColor=new Bs(new Float32Array(this.instanceMatrix.count*3).fill(1),3)),e.toArray(this.instanceColor.array,t*3),this}setMatrixAt(t,e){return e.toArray(this.instanceMatrix.array,t*16),this}setMorphAt(t,e){let n=e.morphTargetInfluences,i=n.length+1;this.morphTexture===null&&(this.morphTexture=new Os(new Float32Array(i*this.count),i,this.count,ba,mn));let r=this.morphTexture.source.data.data,a=0;for(let c=0;c<n.length;c++)a+=n[c];let o=this.geometry.morphTargetsRelative?1:1-a,l=i*t;return r[l]=o,r.set(n,l+1),this}updateMorphTargets(){}dispose(){super.dispose(),this.instanceMatrix.dispose(),this.instanceColor!==null&&this.instanceColor.dispose(),this.morphTexture!==null&&(this.morphTexture.dispose(),this.morphTexture=null)}},_i=new Vn,pd=new Vt(.5,.5),Nr=new U,ri=class{constructor(t=new vn,e=new vn,n=new vn,i=new vn,r=new vn,a=new vn){this.planes=[t,e,n,i,r,a]}set(t,e,n,i,r,a){let o=this.planes;return o[0].copy(t),o[1].copy(e),o[2].copy(n),o[3].copy(i),o[4].copy(r),o[5].copy(a),this}copy(t){let e=this.planes;for(let n=0;n<6;n++)e[n].copy(t.planes[n]);return this}setFromProjectionMatrix(t,e=fn,n=!1){let i=this.planes,r=t.elements,a=r[0],o=r[1],l=r[2],c=r[3],u=r[4],f=r[5],d=r[6],h=r[7],g=r[8],y=r[9],p=r[10],m=r[11],x=r[12],M=r[13],v=r[14],T=r[15];if(i[0].setComponents(c-a,h-u,m-g,T-x).normalize(),i[1].setComponents(c+a,h+u,m+g,T+x).normalize(),i[2].setComponents(c+o,h+f,m+y,T+M).normalize(),i[3].setComponents(c-o,h-f,m-y,T-M).normalize(),n)i[4].setComponents(l,d,p,v).normalize(),i[5].setComponents(c-l,h-d,m-p,T-v).normalize();else if(i[4].setComponents(c-l,h-d,m-p,T-v).normalize(),e===fn)i[5].setComponents(c+l,h+d,m+p,T+v).normalize();else if(e===es)i[5].setComponents(l,d,p,v).normalize();else throw new Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: "+e);return this}intersectsObject(t){if(t.boundingSphere!==void 0)t.boundingSphere===null&&t.computeBoundingSphere(),_i.copy(t.boundingSphere).applyMatrix4(t.matrixWorld);else{let e=t.geometry;e.boundingSphere===null&&e.computeBoundingSphere(),_i.copy(e.boundingSphere).applyMatrix4(t.matrixWorld)}return this.intersectsSphere(_i)}intersectsSprite(t){_i.center.set(0,0,0);let e=pd.distanceTo(t.center);return _i.radius=.7071067811865476+e,_i.applyMatrix4(t.matrixWorld),this.intersectsSphere(_i)}intersectsSphere(t){let e=this.planes,n=t.center,i=-t.radius;for(let r=0;r<6;r++)if(e[r].distanceToPoint(n)<i)return!1;return!0}intersectsBox(t){let e=this.planes;for(let n=0;n<6;n++){let i=e[n];if(Nr.x=i.normal.x>0?t.max.x:t.min.x,Nr.y=i.normal.y>0?t.max.y:t.min.y,Nr.z=i.normal.z>0?t.max.z:t.min.z,i.distanceToPoint(Nr)<0)return!1}return!0}containsPoint(t){let e=this.planes;for(let n=0;n<6;n++)if(e[n].distanceToPoint(t)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}},Oc=new ne,ta=class s{constructor(){this.coordinateSystem=fn,this._frustums=[],this._count=0}setFromArrayCamera(t){let e=t.cameras,n=this._frustums;for(let i=0;i<e.length;i++){let r=e[i];Oc.multiplyMatrices(r.projectionMatrix,r.matrixWorldInverse),n[i]===void 0&&(n[i]=new ri),n[i].setFromProjectionMatrix(Oc,r.coordinateSystem,r.reversedDepth)}return this._count=e.length,this}getFrustum(t){return this._frustums[t]}intersectsObject(t){let e=this._frustums;for(let n=0;n<this._count;n++)if(e[n].intersectsObject(t))return!0;return!1}intersectsSprite(t){let e=this._frustums;for(let n=0;n<this._count;n++)if(e[n].intersectsSprite(t))return!0;return!1}intersectsSphere(t){let e=this._frustums;for(let n=0;n<this._count;n++)if(e[n].intersectsSphere(t))return!0;return!1}intersectsBox(t){let e=this._frustums;for(let n=0;n<this._count;n++)if(e[n].intersectsBox(t))return!0;return!1}containsPoint(t){let e=this._frustums;for(let n=0;n<this._count;n++)if(e[n].containsPoint(t))return!0;return!1}copy(t){this.coordinateSystem=t.coordinateSystem;let e=this._frustums,n=t._frustums;for(let i=0;i<t._count;i++)e[i]===void 0&&(e[i]=new ri),e[i].copy(n[i]);return this._count=t._count,this}clone(){return new s().copy(this)}};var Pn=class extends Wn{constructor(t){super(),this.isPointsMaterial=!0,this.type="PointsMaterial",this.color=new vt(16777215),this.map=null,this.alphaMap=null,this.size=1,this.sizeAttenuation=!0,this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.alphaMap=t.alphaMap,this.size=t.size,this.sizeAttenuation=t.sizeAttenuation,this.fog=t.fog,this}},Bc=new ne,sl=new Us,Fr=new Vn,Ur=new U,Xn=class extends Ae{constructor(t=new xe,e=new Pn){super(),this.isPoints=!0,this.type="Points",this.geometry=t,this.material=e,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.updateMorphTargets()}copy(t,e){return super.copy(t,e),t.morphTargetInfluences!==void 0?this.morphTargetInfluences=t.morphTargetInfluences.slice():this.morphTargetInfluences=void 0,t.morphTargetDictionary!==void 0?this.morphTargetDictionary=Object.assign({},t.morphTargetDictionary):this.morphTargetDictionary=void 0,this.material=Array.isArray(t.material)?t.material.slice():t.material,this.geometry=t.geometry,this}intersectsFrustum(t){return t.intersectsObject(this)}raycast(t,e){let n=this.geometry,i=this.matrixWorld,r=t.params.Points.threshold,a=n.drawRange;if(n.boundingSphere===null&&n.computeBoundingSphere(),Fr.copy(n.boundingSphere),Fr.applyMatrix4(i),Fr.radius+=r,t.ray.intersectsSphere(Fr)===!1)return;Bc.copy(i).invert(),sl.copy(t.ray).applyMatrix4(Bc);let o=r/((this.scale.x+this.scale.y+this.scale.z)/3),l=o*o,c=n.index,f=n.attributes.position;if(c!==null){let d=Math.max(0,a.start),h=Math.min(c.count,a.start+a.count);for(let g=d,y=h;g<y;g++){let p=c.getX(g);Ur.fromBufferAttribute(f,p),kc(Ur,p,l,i,t,e,this)}}else{let d=Math.max(0,a.start),h=Math.min(f.count,a.start+a.count);for(let g=d,y=h;g<y;g++)Ur.fromBufferAttribute(f,g),kc(Ur,g,l,i,t,e,this)}}updateMorphTargets(){let e=this.geometry.morphAttributes,n=Object.keys(e);if(n.length>0){let i=e[n[0]];if(i!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,a=i.length;r<a;r++){let o=i[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[o]=r}}}}};function kc(s,t,e,n,i,r,a){let o=sl.distanceSqToPoint(s);if(o<e){let l=new U;sl.closestPointToPoint(s,l),l.applyMatrix4(n);let c=i.ray.origin.distanceTo(l);if(c<i.near||c>i.far)return;r.push({distance:c,distanceToRay:Math.sqrt(o),point:l,index:t,face:null,faceIndex:null,barycoord:null,object:a})}}var ks=class extends Ge{constructor(t=[],e=Ii,n,i,r,a,o,l,c,u){super(t,e,n,i,r,a,o,l,c,u),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(t){this.image=t}},Si=class extends Ge{constructor(t,e,n,i,r,a,o,l,c){super(t,e,n,i,r,a,o,l,c),this.isCanvasTexture=!0,this.needsUpdate=!0}};var Yn=class extends Ge{constructor(t,e,n=Sn,i,r,a,o=Fe,l=Fe,c,u=Hn,f=1){if(u!==Hn&&u!==Kn)throw new Error("THREE.DepthTexture: format must be either THREE.DepthFormat or THREE.DepthStencilFormat");let d={width:t,height:e,depth:f};super(d,i,r,a,o,l,u,n,c),this.isDepthTexture=!0,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(t){return super.copy(t),this.source=new is(Object.assign({},t.image)),this.compareFunction=t.compareFunction,this}toJSON(t){let e=super.toJSON(t);return e.compareFunction=this.compareFunction,e}},zs=class extends Yn{constructor(t,e=Sn,n=Ii,i,r,a=Fe,o=Fe,l,c=Hn){let u={width:t,height:t,depth:1},f=[u,u,u,u,u,u];super(t,t,e,n,i,r,a,o,l,c),this.image=f,this.isCubeDepthTexture=!0,this.isCubeTexture=!0}get images(){return this.image}set images(t){this.image=t}},Gs=class extends Ge{constructor(t=null){super(),this.sourceTexture=t,this.isExternalTexture=!0}copy(t){return super.copy(t),this.sourceTexture=t.sourceTexture,this}},Me=class s extends xe{constructor(t=1,e=1,n=1,i=1,r=1,a=1){super(),this.type="BoxGeometry",this.parameters={width:t,height:e,depth:n,widthSegments:i,heightSegments:r,depthSegments:a};let o=this;i=Math.floor(i),r=Math.floor(r),a=Math.floor(a);let l=[],c=[],u=[],f=[],d=0,h=0;g("z","y","x",-1,-1,n,e,t,a,r,0),g("z","y","x",1,-1,n,e,-t,a,r,1),g("x","z","y",1,1,t,n,e,i,a,2),g("x","z","y",1,-1,t,n,-e,i,a,3),g("x","y","z",1,-1,t,e,n,i,r,4),g("x","y","z",-1,-1,t,e,-n,i,r,5),this.setIndex(l),this.setAttribute("position",new he(c,3)),this.setAttribute("normal",new he(u,3)),this.setAttribute("uv",new he(f,2));function g(y,p,m,x,M,v,T,w,_,S,C){let R=v/_,I=T/S,D=v/2,B=T/2,P=w/2,k=_+1,q=S+1,O=0,j=0,H=new U;for(let $=0;$<q;$++){let tt=$*I-B;for(let mt=0;mt<k;mt++){let wt=mt*R-D;H[y]=wt*x,H[p]=tt*M,H[m]=P,c.push(H.x,H.y,H.z),H[y]=0,H[p]=0,H[m]=w>0?1:-1,u.push(H.x,H.y,H.z),f.push(mt/_),f.push(1-$/S),O+=1}}for(let $=0;$<S;$++)for(let tt=0;tt<_;tt++){let mt=d+tt+k*$,wt=d+tt+k*($+1),Q=d+(tt+1)+k*($+1),ct=d+(tt+1)+k*$;l.push(mt,wt,ct),l.push(wt,Q,ct),j+=6}o.addGroup(h,j,C),h+=j,d+=O}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new s(t.width,t.height,t.depth,t.widthSegments,t.heightSegments,t.depthSegments)}};var bi=class s extends xe{constructor(t=1,e=32,n=0,i=Math.PI*2){super(),this.type="CircleGeometry",this.parameters={radius:t,segments:e,thetaStart:n,thetaLength:i},e=Math.max(3,e);let r=[],a=[],o=[],l=[],c=new U,u=new Vt;a.push(0,0,0),o.push(0,0,1),l.push(.5,.5);for(let f=0,d=3;f<=e;f++,d+=3){let h=n+f/e*i;c.x=t*Math.cos(h),c.y=t*Math.sin(h),a.push(c.x,c.y,c.z),o.push(0,0,1),u.x=(a[d]/t+1)/2,u.y=(a[d+1]/t+1)/2,l.push(u.x,u.y)}for(let f=1;f<=e;f++)r.push(f,f+1,0);this.setIndex(r),this.setAttribute("position",new he(a,3)),this.setAttribute("normal",new he(o,3)),this.setAttribute("uv",new he(l,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new s(t.radius,t.segments,t.thetaStart,t.thetaLength)}},Ue=class s extends xe{constructor(t=1,e=1,n=1,i=32,r=1,a=!1,o=0,l=Math.PI*2){super(),this.type="CylinderGeometry",this.parameters={radiusTop:t,radiusBottom:e,height:n,radialSegments:i,heightSegments:r,openEnded:a,thetaStart:o,thetaLength:l};let c=this;i=Math.floor(i),r=Math.floor(r);let u=[],f=[],d=[],h=[],g=0,y=[],p=n/2,m=0;x(),a===!1&&(t>0&&M(!0),e>0&&M(!1)),this.setIndex(u),this.setAttribute("position",new he(f,3)),this.setAttribute("normal",new he(d,3)),this.setAttribute("uv",new he(h,2));function x(){let v=new U,T=new U,w=0,_=(e-t)/n;for(let S=0;S<=r;S++){let C=[],R=S/r,I=R*(e-t)+t;for(let D=0;D<=i;D++){let B=D/i,P=B*l+o,k=Math.sin(P),q=Math.cos(P);T.x=I*k,T.y=-R*n+p,T.z=I*q,f.push(T.x,T.y,T.z),v.set(k,_,q).normalize(),d.push(v.x,v.y,v.z),h.push(B,1-R),C.push(g++)}y.push(C)}for(let S=0;S<i;S++)for(let C=0;C<r;C++){let R=y[C][S],I=y[C+1][S],D=y[C+1][S+1],B=y[C][S+1];(t>0||C!==0)&&(u.push(R,I,B),w+=3),(e>0||C!==r-1)&&(u.push(I,D,B),w+=3)}c.addGroup(m,w,0),m+=w}function M(v){let T=g,w=new Vt,_=new U,S=0,C=v===!0?t:e,R=v===!0?1:-1;for(let D=1;D<=i;D++)f.push(0,p*R,0),d.push(0,R,0),h.push(.5,.5),g++;let I=g;for(let D=0;D<=i;D++){let P=D/i*l+o,k=Math.cos(P),q=Math.sin(P);_.x=C*q,_.y=p*R,_.z=C*k,f.push(_.x,_.y,_.z),d.push(0,R,0),w.x=k*.5+.5,w.y=q*.5*R+.5,h.push(w.x,w.y),g++}for(let D=0;D<i;D++){let B=T+D,P=I+D;v===!0?u.push(P,P+1,B):u.push(P+1,P,B),S+=3}c.addGroup(m,S,v===!0?1:2),m+=S}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new s(t.radiusTop,t.radiusBottom,t.height,t.radialSegments,t.heightSegments,t.openEnded,t.thetaStart,t.thetaLength)}},wi=class s extends Ue{constructor(t=1,e=1,n=32,i=1,r=!1,a=0,o=Math.PI*2){super(0,t,e,n,i,r,a,o),this.type="ConeGeometry",this.parameters={radius:t,height:e,radialSegments:n,heightSegments:i,openEnded:r,thetaStart:a,thetaLength:o}}static fromJSON(t){return new s(t.radius,t.height,t.radialSegments,t.heightSegments,t.openEnded,t.thetaStart,t.thetaLength)}},ea=class s extends xe{constructor(t=[],e=[],n=1,i=0){super(),this.type="PolyhedronGeometry",this.parameters={vertices:t,indices:e,radius:n,detail:i};let r=[],a=[];o(i),c(n),u(),this.setAttribute("position",new he(r,3)),this.setAttribute("normal",new he(r.slice(),3)),this.setAttribute("uv",new he(a,2)),i===0?this.computeVertexNormals():this.normalizeNormals();function o(x){let M=new U,v=new U,T=new U;for(let w=0;w<e.length;w+=3)h(e[w+0],M),h(e[w+1],v),h(e[w+2],T),l(M,v,T,x)}function l(x,M,v,T){let w=T+1,_=[];for(let S=0;S<=w;S++){_[S]=[];let C=x.clone().lerp(v,S/w),R=M.clone().lerp(v,S/w),I=w-S;for(let D=0;D<=I;D++)D===0&&S===w?_[S][D]=C:_[S][D]=C.clone().lerp(R,D/I)}for(let S=0;S<w;S++)for(let C=0;C<2*(w-S)-1;C++){let R=Math.floor(C/2);C%2===0?(d(_[S][R+1]),d(_[S+1][R]),d(_[S][R])):(d(_[S][R+1]),d(_[S+1][R+1]),d(_[S+1][R]))}}function c(x){let M=new U;for(let v=0;v<r.length;v+=3)M.x=r[v+0],M.y=r[v+1],M.z=r[v+2],M.normalize().multiplyScalar(x),r[v+0]=M.x,r[v+1]=M.y,r[v+2]=M.z}function u(){let x=new U;for(let M=0;M<r.length;M+=3){x.x=r[M+0],x.y=r[M+1],x.z=r[M+2];let v=p(x)/2/Math.PI+.5,T=m(x)/Math.PI+.5;a.push(v,1-T)}g(),f()}function f(){for(let x=0;x<a.length;x+=6){let M=a[x+0],v=a[x+2],T=a[x+4],w=Math.max(M,v,T),_=Math.min(M,v,T);w>.9&&_<.1&&(M<.2&&(a[x+0]+=1),v<.2&&(a[x+2]+=1),T<.2&&(a[x+4]+=1))}}function d(x){r.push(x.x,x.y,x.z)}function h(x,M){let v=x*3;M.x=t[v+0],M.y=t[v+1],M.z=t[v+2]}function g(){let x=new U,M=new U,v=new U,T=new U,w=new Vt,_=new Vt,S=new Vt;for(let C=0,R=0;C<r.length;C+=9,R+=6){x.set(r[C+0],r[C+1],r[C+2]),M.set(r[C+3],r[C+4],r[C+5]),v.set(r[C+6],r[C+7],r[C+8]),w.set(a[R+0],a[R+1]),_.set(a[R+2],a[R+3]),S.set(a[R+4],a[R+5]),T.copy(x).add(M).add(v).divideScalar(3);let I=p(T);y(w,R+0,x,I),y(_,R+2,M,I),y(S,R+4,v,I)}}function y(x,M,v,T){T<0&&x.x===1&&(a[M]=x.x-1),v.x===0&&v.z===0&&(a[M]=T/2/Math.PI+.5)}function p(x){return Math.atan2(x.z,-x.x)}function m(x){return Math.atan2(-x.y,Math.sqrt(x.x*x.x+x.z*x.z))}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new s(t.vertices,t.indices,t.radius,t.detail)}};var Hs=class s extends ea{constructor(t=1,e=0){let n=(1+Math.sqrt(5))/2,i=[-1,n,0,1,n,0,-1,-n,0,1,-n,0,0,-1,n,0,1,n,0,-1,-n,0,1,-n,n,0,-1,n,0,1,-n,0,-1,-n,0,1],r=[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1];super(i,r,t,e),this.type="IcosahedronGeometry",this.parameters={radius:t,detail:e}}static fromJSON(t){return new s(t.radius,t.detail)}};var Vs=class s extends xe{constructor(t=1,e=1,n=1,i=1){super(),this.type="PlaneGeometry",this.parameters={width:t,height:e,widthSegments:n,heightSegments:i};let r=t/2,a=e/2,o=Math.floor(n),l=Math.floor(i),c=o+1,u=l+1,f=t/o,d=e/l,h=[],g=[],y=[],p=[];for(let m=0;m<u;m++){let x=m*d-a;for(let M=0;M<c;M++){let v=M*f-r;g.push(v,-x,0),y.push(0,0,1),p.push(M/o),p.push(1-m/l)}}for(let m=0;m<l;m++)for(let x=0;x<o;x++){let M=x+c*m,v=x+c*(m+1),T=x+1+c*(m+1),w=x+1+c*m;h.push(M,v,w),h.push(v,T,w)}this.setIndex(h),this.setAttribute("position",new he(g,3)),this.setAttribute("normal",new he(y,3)),this.setAttribute("uv",new he(p,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new s(t.width,t.height,t.widthSegments,t.heightSegments)}};var Ti=class s extends xe{constructor(t=1,e=.4,n=12,i=48,r=Math.PI*2,a=0,o=Math.PI*2){super(),this.type="TorusGeometry",this.parameters={radius:t,tube:e,radialSegments:n,tubularSegments:i,arc:r,thetaStart:a,thetaLength:o},n=Math.floor(n),i=Math.floor(i);let l=[],c=[],u=[],f=[],d=new U,h=new U,g=new U;for(let y=0;y<=n;y++){let p=a+y/n*o;for(let m=0;m<=i;m++){let x=m/i*r;h.x=(t+e*Math.cos(p))*Math.cos(x),h.y=(t+e*Math.cos(p))*Math.sin(x),h.z=e*Math.sin(p),c.push(h.x,h.y,h.z),d.x=t*Math.cos(x),d.y=t*Math.sin(x),g.subVectors(h,d).normalize(),u.push(g.x,g.y,g.z),f.push(m/i),f.push(y/n)}}for(let y=1;y<=n;y++)for(let p=1;p<=i;p++){let m=(i+1)*y+p-1,x=(i+1)*(y-1)+p-1,M=(i+1)*(y-1)+p,v=(i+1)*y+p;l.push(m,x,v),l.push(x,M,v)}this.setIndex(l),this.setAttribute("position",new he(c,3)),this.setAttribute("normal",new he(u,3)),this.setAttribute("uv",new he(f,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new s(t.radius,t.tube,t.radialSegments,t.tubularSegments,t.arc,t.thetaStart,t.thetaLength)}};function Di(s){let t={};for(let e in s){t[e]={};for(let n in s[e]){let i=s[e][n];if(zc(i))i.isRenderTargetTexture?(Nt("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),t[e][n]=null):t[e][n]=i.clone();else if(Array.isArray(i))if(zc(i[0])){let r=[];for(let a=0,o=i.length;a<o;a++)r[a]=i[a].clone();t[e][n]=r}else t[e][n]=i.slice();else t[e][n]=i}}return t}function Ke(s){let t={};for(let e=0;e<s.length;e++){let n=Di(s[e]);for(let i in n)t[i]=n[i]}return t}function zc(s){return s&&(s.isColor||s.isMatrix3||s.isMatrix4||s.isVector2||s.isVector3||s.isVector4||s.isTexture||s.isQuaternion)}function md(s){let t=[];for(let e=0;e<s.length;e++)t.push(s[e].clone());return t}function Fl(s){let t=s.getRenderTarget();return t===null?s.outputColorSpace:t.isXRRenderTarget===!0?t.texture.colorSpace:Kt.workingColorSpace}var ro={clone:Di,merge:Ke},gd=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,xd=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`,pn=class extends Wn{constructor(t){super(),this.isShaderMaterial=!0,this.type="ShaderMaterial",this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=gd,this.fragmentShader=xd,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,t!==void 0&&this.setValues(t)}copy(t){return super.copy(t),this.fragmentShader=t.fragmentShader,this.vertexShader=t.vertexShader,this.uniforms=Di(t.uniforms),this.uniformsGroups=md(t.uniformsGroups),this.defines=Object.assign({},t.defines),this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.fog=t.fog,this.lights=t.lights,this.clipping=t.clipping,this.extensions=Object.assign({},t.extensions),this.glslVersion=t.glslVersion,this.defaultAttributeValues=Object.assign({},t.defaultAttributeValues),this.index0AttributeName=t.index0AttributeName,this.uniformsNeedUpdate=t.uniformsNeedUpdate,this}toJSON(t){let e=super.toJSON(t);e.glslVersion=this.glslVersion,e.uniforms={};for(let i in this.uniforms){let a=this.uniforms[i].value;a&&a.isTexture?e.uniforms[i]={type:"t",value:a.toJSON(t).uuid}:a&&a.isColor?e.uniforms[i]={type:"c",value:a.getHex()}:a&&a.isVector2?e.uniforms[i]={type:"v2",value:a.toArray()}:a&&a.isVector3?e.uniforms[i]={type:"v3",value:a.toArray()}:a&&a.isVector4?e.uniforms[i]={type:"v4",value:a.toArray()}:a&&a.isMatrix3?e.uniforms[i]={type:"m3",value:a.toArray()}:a&&a.isMatrix4?e.uniforms[i]={type:"m4",value:a.toArray()}:e.uniforms[i]={value:a}}Object.keys(this.defines).length>0&&(e.defines=this.defines),e.vertexShader=this.vertexShader,e.fragmentShader=this.fragmentShader,e.lights=this.lights,e.clipping=this.clipping;let n={};for(let i in this.extensions)this.extensions[i]===!0&&(n[i]=!0);return Object.keys(n).length>0&&(e.extensions=n),e}fromJSON(t,e){if(super.fromJSON(t,e),t.uniforms!==void 0)for(let n in t.uniforms){let i=t.uniforms[n];switch(this.uniforms[n]={},i.type){case"t":this.uniforms[n].value=e[i.value]||null;break;case"c":this.uniforms[n].value=new vt().setHex(i.value);break;case"v2":this.uniforms[n].value=new Vt().fromArray(i.value);break;case"v3":this.uniforms[n].value=new U().fromArray(i.value);break;case"v4":this.uniforms[n].value=new ge().fromArray(i.value);break;case"m3":this.uniforms[n].value=new Bt().fromArray(i.value);break;case"m4":this.uniforms[n].value=new ne().fromArray(i.value);break;default:this.uniforms[n].value=i.value}}if(t.defines!==void 0&&(this.defines=t.defines),t.vertexShader!==void 0&&(this.vertexShader=t.vertexShader),t.fragmentShader!==void 0&&(this.fragmentShader=t.fragmentShader),t.glslVersion!==void 0&&(this.glslVersion=t.glslVersion),t.extensions!==void 0)for(let n in t.extensions)this.extensions[n]=t.extensions[n];return t.lights!==void 0&&(this.lights=t.lights),t.clipping!==void 0&&(this.clipping=t.clipping),this}},na=class extends pn{constructor(t){super(t),this.isRawShaderMaterial=!0,this.type="RawShaderMaterial"}},Re=class extends Wn{constructor(t){super(),this.isMeshStandardMaterial=!0,this.type="MeshStandardMaterial",this.defines={STANDARD:""},this.color=new vt(16777215),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new vt(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=io,this.normalScale=new Vt(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new Mn,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.defines={STANDARD:""},this.color.copy(t.color),this.roughness=t.roughness,this.metalness=t.metalness,this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.emissive.copy(t.emissive),this.emissiveMap=t.emissiveMap,this.emissiveIntensity=t.emissiveIntensity,this.bumpMap=t.bumpMap,this.bumpScale=t.bumpScale,this.normalMap=t.normalMap,this.normalMapType=t.normalMapType,this.normalScale.copy(t.normalScale),this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.roughnessMap=t.roughnessMap,this.metalnessMap=t.metalnessMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.envMapIntensity=t.envMapIntensity,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.flatShading=t.flatShading,this.fog=t.fog,this}},In=class extends Re{constructor(t){super(),this.isMeshPhysicalMaterial=!0,this.defines={STANDARD:"",PHYSICAL:""},this.type="MeshPhysicalMaterial",this.anisotropyRotation=0,this.anisotropyMap=null,this.clearcoatMap=null,this.clearcoatRoughness=0,this.clearcoatRoughnessMap=null,this.clearcoatNormalScale=new Vt(1,1),this.clearcoatNormalMap=null,this.diffuseRoughnessMap=null,this.ior=1.5,Object.defineProperty(this,"reflectivity",{get:function(){return Zt(2.5*(this.ior-1)/(this.ior+1),0,1)},set:function(e){this.ior=(1+.4*e)/(1-.4*e)}}),this.iridescenceMap=null,this.iridescenceIOR=1.3,this.iridescenceThicknessMinimum=100,this.iridescenceThicknessMaximum=400,this.iridescenceThicknessMap=null,this.sheenColor=new vt(0),this.sheenColorMap=null,this.sheenRoughness=1,this.sheenRoughnessMap=null,this.transmissionMap=null,this.thickness=0,this.thicknessMap=null,this.attenuationDistance=1/0,this.attenuationColor=new vt(1,1,1),this.specularIntensity=1,this.specularIntensityMap=null,this.specularColor=new vt(1,1,1),this.specularColorMap=null,this._anisotropy=0,this._clearcoat=0,this._diffuseRoughness=0,this._dispersion=0,this._iridescence=0,this._retroreflectivity=0,this._sheen=0,this._transmission=0,this.setValues(t)}get anisotropy(){return this._anisotropy}set anisotropy(t){this._anisotropy>0!=t>0&&this.version++,this._anisotropy=t}get clearcoat(){return this._clearcoat}set clearcoat(t){this._clearcoat>0!=t>0&&this.version++,this._clearcoat=t}get diffuseRoughness(){return this._diffuseRoughness}set diffuseRoughness(t){this._diffuseRoughness>0!=t>0&&this.version++,this._diffuseRoughness=t}get iridescence(){return this._iridescence}set iridescence(t){this._iridescence>0!=t>0&&this.version++,this._iridescence=t}get dispersion(){return this._dispersion}set dispersion(t){this._dispersion>0!=t>0&&this.version++,this._dispersion=t}get retroreflectivity(){return this._retroreflectivity}set retroreflectivity(t){this._retroreflectivity>0!=t>0&&this.version++,this._retroreflectivity=t}get sheen(){return this._sheen}set sheen(t){this._sheen>0!=t>0&&this.version++,this._sheen=t}get transmission(){return this._transmission}set transmission(t){this._transmission>0!=t>0&&this.version++,this._transmission=t}get iridescenceThicknessRange(){return yi('MeshPhysicalMaterial: The "iridescenceThicknessRange" property has been replaced by "iridescenceThicknessMinimum" and "iridescenceThicknessMaximum".'),[this.iridescenceThicknessMinimum,this.iridescenceThicknessMaximum]}set iridescenceThicknessRange(t){yi('MeshPhysicalMaterial: The "iridescenceThicknessRange" property has been replaced by "iridescenceThicknessMinimum" and "iridescenceThicknessMaximum".'),this.iridescenceThicknessMinimum=t[0],this.iridescenceThicknessMaximum=t[1]}copy(t){return super.copy(t),this.defines={STANDARD:"",PHYSICAL:""},this.anisotropy=t.anisotropy,this.anisotropyRotation=t.anisotropyRotation,this.anisotropyMap=t.anisotropyMap,this.clearcoat=t.clearcoat,this.clearcoatMap=t.clearcoatMap,this.clearcoatRoughness=t.clearcoatRoughness,this.clearcoatRoughnessMap=t.clearcoatRoughnessMap,this.clearcoatNormalMap=t.clearcoatNormalMap,this.clearcoatNormalScale.copy(t.clearcoatNormalScale),this.diffuseRoughness=t.diffuseRoughness,this.diffuseRoughnessMap=t.diffuseRoughnessMap,this.dispersion=t.dispersion,this.ior=t.ior,this.iridescence=t.iridescence,this.iridescenceMap=t.iridescenceMap,this.iridescenceIOR=t.iridescenceIOR,this.iridescenceThicknessMinimum=t.iridescenceThicknessMinimum,this.iridescenceThicknessMaximum=t.iridescenceThicknessMaximum,this.iridescenceThicknessMap=t.iridescenceThicknessMap,this.retroreflectivity=t.retroreflectivity,this.sheen=t.sheen,this.sheenColor.copy(t.sheenColor),this.sheenColorMap=t.sheenColorMap,this.sheenRoughness=t.sheenRoughness,this.sheenRoughnessMap=t.sheenRoughnessMap,this.transmission=t.transmission,this.transmissionMap=t.transmissionMap,this.thickness=t.thickness,this.thicknessMap=t.thicknessMap,this.attenuationDistance=t.attenuationDistance,this.attenuationColor.copy(t.attenuationColor),this.specularIntensity=t.specularIntensity,this.specularIntensityMap=t.specularIntensityMap,this.specularColor.copy(t.specularColor),this.specularColorMap=t.specularColorMap,this}};var ia=class extends Wn{constructor(t){super(),this.isMeshDepthMaterial=!0,this.type="MeshDepthMaterial",this.depthPacking=xh,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(t)}copy(t){return super.copy(t),this.depthPacking=t.depthPacking,this.map=t.map,this.alphaMap=t.alphaMap,this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this}},sa=class extends Wn{constructor(t){super(),this.isMeshDistanceMaterial=!0,this.type="MeshDistanceMaterial",this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(t)}copy(t){return super.copy(t),this.map=t.map,this.alphaMap=t.alphaMap,this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this}};function $i(s,t){return!s||s.constructor===t?s:typeof t.BYTES_PER_ELEMENT=="number"?new t(s):Array.prototype.slice.call(s)}function Or(s){return s!==void 0&&s.inTangents!==void 0&&s.outTangents!==void 0}var ai=class{constructor(t,e,n,i){this.parameterPositions=t,this._cachedIndex=0,this.resultBuffer=i!==void 0?i:new e.constructor(n),this.sampleValues=e,this.valueSize=n,this.settings=null,this.DefaultSettings_={}}evaluate(t){let e=this.parameterPositions,n=this._cachedIndex,i=e[n],r=e[n-1];n:{t:{let a;e:{i:if(!(t<i)){for(let o=n+2;;){if(i===void 0){if(t<r)break i;return n=e.length,this._cachedIndex=n,this.copySampleValue_(n-1)}if(n===o)break;if(r=i,i=e[++n],t<i)break t}a=e.length;break e}if(!(t>=r)){let o=e[1];t<o&&(n=2,r=o);for(let l=n-2;;){if(r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(n===l)break;if(i=r,r=e[--n-1],t>=r)break t}a=n,n=0;break e}break n}for(;n<a;){let o=n+a>>>1;t<e[o]?a=o:n=o+1}if(i=e[n],r=e[n-1],r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(i===void 0)return n=e.length,this._cachedIndex=n,this.copySampleValue_(n-1)}this._cachedIndex=n,this.intervalChanged_(n,r,i)}return this.interpolate_(n,r,t,i)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(t){let e=this.resultBuffer,n=this.sampleValues,i=this.valueSize,r=t*i;for(let a=0;a!==i;++a)e[a]=n[r+a];return e}interpolate_(){throw new Error("THREE.Interpolant: Call to abstract method.")}intervalChanged_(){}},ra=class extends ai{constructor(t,e,n,i){super(t,e,n,i),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:el,endingEnd:el}}intervalChanged_(t,e,n){let i=this.parameterPositions,r=t-2,a=t+1,o=i[r],l=i[a];if(o===void 0)switch(this.getSettings_().endingStart){case nl:r=t,o=2*e-n;break;case il:r=i.length-2,o=e+i[r]-i[r+1];break;default:r=t,o=n}if(l===void 0)switch(this.getSettings_().endingEnd){case nl:a=t,l=2*n-e;break;case il:a=1,l=n+i[1]-i[0];break;default:a=t-1,l=e}let c=(n-e)*.5,u=this.valueSize;this._weightPrev=c/(e-o),this._weightNext=c/(l-n),this._offsetPrev=r*u,this._offsetNext=a*u}interpolate_(t,e,n,i){let r=this.resultBuffer,a=this.sampleValues,o=this.valueSize,l=t*o,c=l-o,u=this._offsetPrev,f=this._offsetNext,d=this._weightPrev,h=this._weightNext,g=(n-e)/(i-e),y=g*g,p=y*g,m=-d*p+2*d*y-d*g,x=(1+d)*p+(-1.5-2*d)*y+(-.5+d)*g+1,M=(-1-h)*p+(1.5+h)*y+.5*g,v=h*p-h*y;for(let T=0;T!==o;++T)r[T]=m*a[u+T]+x*a[c+T]+M*a[l+T]+v*a[f+T];return r}},aa=class extends ai{constructor(t,e,n,i){super(t,e,n,i)}interpolate_(t,e,n,i){let r=this.resultBuffer,a=this.sampleValues,o=this.valueSize,l=t*o,c=l-o,u=(n-e)/(i-e),f=1-u;for(let d=0;d!==o;++d)r[d]=a[c+d]*f+a[l+d]*u;return r}},oa=class extends ai{constructor(t,e,n,i){super(t,e,n,i)}interpolate_(t){return this.copySampleValue_(t-1)}},la=class extends ai{interpolate_(t,e,n,i){let r=this.resultBuffer,a=this.sampleValues,o=this.valueSize,l=t*o,c=l-o,u=this.inTangents,f=this.outTangents;if(!u||!f){let g=(n-e)/(i-e),y=1-g;for(let p=0;p!==o;++p)r[p]=a[c+p]*y+a[l+p]*g;return r}let d=o*2,h=t-1;for(let g=0;g!==o;++g){let y=a[c+g],p=a[l+g],m=h*d+g*2,x=f[m],M=f[m+1],v=t*d+g*2,T=u[v],w=u[v+1],_=yd(n,e,x,T,i);r[g]=Lh(_,y,M,w,p)}return r}};function Lh(s,t,e,n,i){let r=1-s;return r*r*r*t+3*r*r*s*e+3*r*s*s*n+s*s*s*i}function _d(s,t,e,n,i){let r=1-s;return 3*r*r*(e-t)+6*r*s*(n-e)+3*s*s*(i-n)}function yd(s,t,e,n,i){let r=(s-t)/(i-t);for(let a=0;a<8;a++){let o=Lh(r,t,e,n,i)-s;if(Math.abs(o)<1e-10)break;let l=_d(r,t,e,n,i);if(Math.abs(l)<1e-10)break;r=Math.max(0,Math.min(1,r-o/l))}return r}var ln=class{constructor(t,e,n,i){if(t===void 0)throw new Error("THREE.KeyframeTrack: track name is undefined");if(e===void 0||e.length===0)throw new Error("THREE.KeyframeTrack: no keyframes in track named "+t);this.name=t,this.times=$i(e,this.TimeBufferType),this.values=$i(n,this.ValueBufferType),this.setInterpolation(i||this.DefaultInterpolation)}static toJSON(t){let e=t.constructor,n;if(e.toJSON!==this.toJSON)n=e.toJSON(t);else{n={name:t.name,times:$i(t.times,Array),values:$i(t.values,Array)};let i=t.getInterpolation();i!==t.DefaultInterpolation&&(n.interpolation=i),Or(t.settings)&&(n.settings={inTangents:$i(t.settings.inTangents,Array),outTangents:$i(t.settings.outTangents,Array)})}return n.type=t.ValueTypeName,n}InterpolantFactoryMethodDiscrete(t){return new oa(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodLinear(t){return new aa(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodSmooth(t){return new ra(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodBezier(t){let e=new la(this.times,this.values,this.getValueSize(),t);return this.settings&&(e.inTangents=this.settings.inTangents,e.outTangents=this.settings.outTangents),e}setInterpolation(t){let e;switch(t){case Es:e=this.InterpolantFactoryMethodDiscrete;break;case $r:e=this.InterpolantFactoryMethodLinear;break;case zr:e=this.InterpolantFactoryMethodSmooth;break;case tl:e=this.InterpolantFactoryMethodBezier;break}if(e===void 0){let n="unsupported interpolation for "+this.ValueTypeName+" keyframe track named "+this.name;if(this.createInterpolant===void 0)if(t!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw new Error(n);return Nt("KeyframeTrack:",n),this}return this.createInterpolant=e,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return Es;case this.InterpolantFactoryMethodLinear:return $r;case this.InterpolantFactoryMethodSmooth:return zr;case this.InterpolantFactoryMethodBezier:return tl}}getValueSize(){return this.values.length/this.times.length}shift(t){if(t!==0){let e=this.times;for(let n=0,i=e.length;n!==i;++n)e[n]+=t;Or(this.settings)&&(Gc(this.settings.inTangents,t),Gc(this.settings.outTangents,t))}return this}scale(t){if(t!==1){let e=this.times;for(let n=0,i=e.length;n!==i;++n)e[n]*=t;Or(this.settings)&&(Hc(this.settings.inTangents,t),Hc(this.settings.outTangents,t))}return this}trim(t,e){let n=this.times,i=n.length,r=0,a=i-1;for(;r!==i&&n[r]<t;)++r;for(;a!==-1&&n[a]>e;)--a;if(++a,r!==0||a!==i){r>=a&&(a=Math.max(a,1),r=a-1);let o=this.getValueSize();this.times=n.slice(r,a),this.values=this.values.slice(r*o,a*o)}return this}validate(){let t=!0,e=this.getValueSize();e-Math.floor(e)!==0&&(Ot("KeyframeTrack: Invalid value size in track.",this),t=!1);let n=this.times,i=this.values,r=n.length;r===0&&(Ot("KeyframeTrack: Track is empty.",this),t=!1);let a=null;for(let o=0;o!==r;o++){let l=n[o];if(typeof l=="number"&&isNaN(l)){Ot("KeyframeTrack: Time is not a valid number.",this,o,l),t=!1;break}if(a!==null&&a>l){Ot("KeyframeTrack: Out of order keys.",this,o,l,a),t=!1;break}a=l}if(i!==void 0&&Xu(i))for(let o=0,l=i.length;o!==l;++o){let c=i[o];if(isNaN(c)){Ot("KeyframeTrack: Value is not a valid number.",this,o,c),t=!1;break}}return t}optimize(){let t=this.times.slice(),e=this.values.slice(),n=this.getValueSize(),i=this.getInterpolation()===zr,r=t.length-1,a=1;for(let o=1;o<r;++o){let l=!1,c=t[o],u=t[o+1];if(c!==u&&(o!==1||c!==t[0]))if(i)l=!0;else{let f=o*n,d=f-n,h=f+n;for(let g=0;g!==n;++g){let y=e[f+g];if(y!==e[d+g]||y!==e[h+g]){l=!0;break}}}if(l){if(o!==a){t[a]=t[o];let f=o*n,d=a*n;for(let h=0;h!==n;++h)e[d+h]=e[f+h]}++a}}if(r>0){t[a]=t[r];for(let o=r*n,l=a*n,c=0;c!==n;++c)e[l+c]=e[o+c];++a}return a!==t.length?(this.times=t.slice(0,a),this.values=e.slice(0,a*n)):(this.times=t,this.values=e),this}clone(){let t=this.times.slice(),e=this.values.slice(),n=this.constructor,i=new n(this.name,t,e);return i.createInterpolant=this.createInterpolant,Or(this.settings)&&(i.settings={inTangents:this.settings.inTangents.slice(),outTangents:this.settings.outTangents.slice()}),i}};function Gc(s,t){for(let e=0,n=s.length;e!==n;e+=2)s[e]+=t}function Hc(s,t){for(let e=0,n=s.length;e!==n;e+=2)s[e]*=t}ln.prototype.ValueTypeName="";ln.prototype.TimeBufferType=Float32Array;ln.prototype.ValueBufferType=Float32Array;ln.prototype.DefaultInterpolation=$r;var oi=class extends ln{constructor(t,e,n){super(t,e,n)}};oi.prototype.ValueTypeName="bool";oi.prototype.ValueBufferType=Array;oi.prototype.DefaultInterpolation=Es;oi.prototype.InterpolantFactoryMethodLinear=void 0;oi.prototype.InterpolantFactoryMethodSmooth=void 0;var ca=class extends ln{constructor(t,e,n,i){super(t,e,n,i)}};ca.prototype.ValueTypeName="color";var ha=class extends ln{constructor(t,e,n,i){super(t,e,n,i)}};ha.prototype.ValueTypeName="number";var ua=class extends ai{constructor(t,e,n,i){super(t,e,n,i)}interpolate_(t,e,n,i){let r=this.resultBuffer,a=this.sampleValues,o=this.valueSize,l=(n-e)/(i-e),c=t*o;for(let u=c+o;c!==u;c+=4)je.slerpFlat(r,0,a,c-o,a,c,l);return r}},Ws=class extends ln{constructor(t,e,n,i){super(t,e,n,i)}InterpolantFactoryMethodLinear(t){return new ua(this.times,this.values,this.getValueSize(),t)}};Ws.prototype.ValueTypeName="quaternion";Ws.prototype.InterpolantFactoryMethodSmooth=void 0;var li=class extends ln{constructor(t,e,n){super(t,e,n)}};li.prototype.ValueTypeName="string";li.prototype.ValueBufferType=Array;li.prototype.DefaultInterpolation=Es;li.prototype.InterpolantFactoryMethodLinear=void 0;li.prototype.InterpolantFactoryMethodSmooth=void 0;var da=class extends ln{constructor(t,e,n,i){super(t,e,n,i)}};da.prototype.ValueTypeName="vector";var fa=class{constructor(t,e,n){let i=this,r=!1,a=0,o=0,l,c=[];this.onStart=void 0,this.onLoad=t,this.onProgress=e,this.onError=n,this._abortController=null,this.itemStart=function(u){o++,r===!1&&i.onStart!==void 0&&i.onStart(u,a,o),r=!0},this.itemEnd=function(u){a++,i.onProgress!==void 0&&i.onProgress(u,a,o),a===o&&(r=!1,i.onLoad!==void 0&&i.onLoad())},this.itemError=function(u){i.onError!==void 0&&i.onError(u)},this.resolveURL=function(u){return u=u.normalize("NFC"),l?l(u):u},this.setURLModifier=function(u){return l=u,this},this.addHandler=function(u,f){return c.push(u,f),this},this.removeHandler=function(u){let f=c.indexOf(u);return f!==-1&&c.splice(f,2),this},this.getHandler=function(u){for(let f=0,d=c.length;f<d;f+=2){let h=c[f],g=c[f+1];if(h.global&&(h.lastIndex=0),h.test(u))return g}return null},this.abort=function(){return this.abortController.abort(),this._abortController=null,this}}get abortController(){return this._abortController||(this._abortController=new AbortController),this._abortController}},Dh=new fa,pa=class{constructor(t){this.manager=t!==void 0?t:Dh,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={},this.priority="auto",this.cache="default",typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}load(){}loadAsync(t,e){let n=this;return new Promise(function(i,r){n.load(t,i,e,r)})}parse(){}setCrossOrigin(t){return this.crossOrigin=t,this}setWithCredentials(t){return this.withCredentials=t,this}setPath(t){return this.path=t,this}setResourcePath(t){return this.resourcePath=t,this}setRequestHeader(t){return this.requestHeader=t,this}setPriority(t){return this.priority=t,this}setCache(t){return this.cache=t,this}abort(){return this}};pa.DEFAULT_MATERIAL_NAME="__DEFAULT";var Ei=class extends Ae{static registerNode(t){this.prototype._lightNode=t}constructor(t,e=1){super(),this.isLight=!0,this.type="Light",this.color=new vt(t),this.intensity=e}copy(t,e){return super.copy(t,e),this.color.copy(t.color),this.intensity=t.intensity,this}toJSON(t){let e=super.toJSON(t);return e.object.color=this.color.getHex(),e.object.intensity=this.intensity,e}},qs=class extends Ei{constructor(t,e,n){super(t,n),this.isHemisphereLight=!0,this.type="HemisphereLight",this.position.copy(Ae.DEFAULT_UP),this.updateMatrix(),this.groundColor=new vt(e)}copy(t,e){return super.copy(t,e),this.groundColor.copy(t.groundColor),this}toJSON(t){let e=super.toJSON(t);return e.object.groundColor=this.groundColor.getHex(),e}},jo=new ne,Vc=new U,Wc=new U,rs=class{constructor(t){this.camera=t,this.intensity=1,this.bias=0,this.biasNode=null,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new Vt(512,512),this.mapType=nn,this.map=null,this.mapPass=null,this.matrix=new ne,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new ri,this._frameExtents=new Vt(1,1),this._viewportCount=1,this._viewports=[new ge(0,0,1,1)]}getViewportCount(){return this._viewportCount}getCamera(){return this.camera}getFrustum(){return this._frustum}updateMatrices(t){let e=this.camera;Vc.setFromMatrixPosition(t.matrixWorld),e.position.copy(Vc),Wc.setFromMatrixPosition(t.target.matrixWorld),e.lookAt(Wc),e.updateMatrixWorld(),this._updateMatrix(e,this.matrix,this._frustum)}_updateMatrix(t,e,n,i){jo.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse),n.setFromProjectionMatrix(jo,t.coordinateSystem,t.reversedDepth);let r=this._frameExtents,a=i?i.z/r.x:1,o=i?i.w/r.y:1,l=i?i.x/r.x:0,c=i?i.y/r.y:0;t.coordinateSystem===es||t.reversedDepth?e.set(.5*a,0,0,.5*a+l,0,.5*o,0,.5*o+c,0,0,1,0,0,0,0,1):e.set(.5*a,0,0,.5*a+l,0,.5*o,0,.5*o+c,0,0,.5,.5,0,0,0,1),e.multiply(jo)}getViewport(t){return this._viewports[t]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(t){return this.camera=t.camera.clone(),this.intensity=t.intensity,this.bias=t.bias,this.radius=t.radius,this.autoUpdate=t.autoUpdate,this.needsUpdate=t.needsUpdate,this.normalBias=t.normalBias,this.blurSamples=t.blurSamples,this.mapSize.copy(t.mapSize),this.mapType=t.mapType,this.biasNode=t.biasNode,this}clone(){return new this.constructor().copy(this)}toJSON(){let t={};return t.intensity=this.intensity,t.bias=this.bias,t.normalBias=this.normalBias,t.radius=this.radius,t.blurSamples=this.blurSamples,t.mapSize=this.mapSize.toArray(),t.mapType=this.mapType,t.camera=this.camera.toJSON(!1).object,delete t.camera.matrix,t}},Br=new U,kr=new je,En=new U,Xs=class extends Ae{constructor(){super(),this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new ne,this.projectionMatrix=new ne,this.projectionMatrixInverse=new ne,this.coordinateSystem=fn,this._reversedDepth=!1}get reversedDepth(){return this._reversedDepth}copy(t,e){return super.copy(t,e),this.matrixWorldInverse.copy(t.matrixWorldInverse),this.projectionMatrix.copy(t.projectionMatrix),this.projectionMatrixInverse.copy(t.projectionMatrixInverse),this.coordinateSystem=t.coordinateSystem,this}getWorldDirection(t){return super.getWorldDirection(t).negate()}updateMatrixWorld(t){super.updateMatrixWorld(t),this.matrixWorld.decompose(Br,kr,En),En.x===1&&En.y===1&&En.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(Br,kr,En.set(1,1,1)).invert()}updateWorldMatrix(t,e,n=!1){super.updateWorldMatrix(t,e,n),this.matrixWorld.decompose(Br,kr,En),En.x===1&&En.y===1&&En.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(Br,kr,En.set(1,1,1)).invert()}clone(){return new this.constructor().copy(this)}},ii=new U,qc=new Vt,Xc=new Vt,ze=class extends Xs{constructor(t=50,e=1,n=.1,i=2e3){super(),this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=t,this.zoom=1,this.near=n,this.far=i,this.focus=10,this.aspect=e,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(t,e){return super.copy(t,e),this.fov=t.fov,this.zoom=t.zoom,this.near=t.near,this.far=t.far,this.focus=t.focus,this.aspect=t.aspect,this.view=t.view===null?null:Object.assign({},t.view),this.filmGauge=t.filmGauge,this.filmOffset=t.filmOffset,this}setFocalLength(t){let e=.5*this.getFilmHeight()/t;this.fov=Ps*2*Math.atan(e),this.updateProjectionMatrix()}getFocalLength(){let t=Math.tan(Lo*.5*this.fov);return .5*this.getFilmHeight()/t}getEffectiveFOV(){return Ps*2*Math.atan(Math.tan(Lo*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(t,e,n){ii.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),e.set(ii.x,ii.y).multiplyScalar(-t/ii.z),ii.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),n.set(ii.x,ii.y).multiplyScalar(-t/ii.z)}getViewSize(t,e){return this.getViewBounds(t,qc,Xc),e.subVectors(Xc,qc)}setViewOffset(t,e,n,i,r,a){this.aspect=t/e,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=t,this.view.fullHeight=e,this.view.offsetX=n,this.view.offsetY=i,this.view.width=r,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let t=this.near,e=t*Math.tan(Lo*.5*this.fov)/this.zoom,n=2*e,i=this.aspect*n,r=-.5*i,a=this.view;if(this.view!==null&&this.view.enabled){let l=a.fullWidth,c=a.fullHeight;r+=a.offsetX*i/l,e-=a.offsetY*n/c,i*=a.width/l,n*=a.height/c}let o=this.filmOffset;o!==0&&(r+=t*o/this.getFilmWidth()),this.projectionMatrix.makePerspective(r,r+i,e,e-n,t,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(t){let e=super.toJSON(t);return e.object.fov=this.fov,e.object.zoom=this.zoom,e.object.near=this.near,e.object.far=this.far,e.object.focus=this.focus,e.object.aspect=this.aspect,this.view!==null&&(e.object.view=Object.assign({},this.view)),e.object.filmGauge=this.filmGauge,e.object.filmOffset=this.filmOffset,e}},rl=class extends rs{constructor(){super(new ze(50,1,.5,500)),this.isSpotLightShadow=!0,this.focus=1,this.aspect=1}updateMatrices(t){let e=this.camera,n=Ps*2*t.angle*this.focus,i=this.mapSize.width/this.mapSize.height*this.aspect,r=t.distance||e.far;(n!==e.fov||i!==e.aspect||r!==e.far)&&(e.fov=n,e.aspect=i,e.far=r,e.updateProjectionMatrix()),super.updateMatrices(t)}copy(t){return super.copy(t),this.focus=t.focus,this.aspect=t.aspect,this}toJSON(){let t=super.toJSON();return t.focus=this.focus,t.aspect=this.aspect,t}},Ys=class extends Ei{constructor(t,e,n=0,i=Math.PI/3,r=0,a=2){super(t,e),this.isSpotLight=!0,this.type="SpotLight",this.position.copy(Ae.DEFAULT_UP),this.updateMatrix(),this.target=new Ae,this.distance=n,this.angle=i,this.penumbra=r,this.decay=a,this.map=null,this.shadow=new rl}get power(){return this.intensity*Math.PI}set power(t){this.intensity=t/Math.PI}dispose(){super.dispose(),this.shadow.dispose()}copy(t,e){return super.copy(t,e),this.distance=t.distance,this.angle=t.angle,this.penumbra=t.penumbra,this.decay=t.decay,this.target=t.target.clone(),this.map=t.map,this.shadow=t.shadow.clone(),this}toJSON(t){let e=super.toJSON(t);return e.object.distance=this.distance,e.object.angle=this.angle,e.object.decay=this.decay,e.object.penumbra=this.penumbra,e.object.target=this.target.uuid,this.map&&this.map.isTexture&&(e.object.map=this.map.toJSON(t).uuid),e.object.shadow=this.shadow.toJSON(),e}},al=class extends rs{constructor(){super(new ze(90,1,.5,500)),this.isPointLightShadow=!0}},Ks=class extends Ei{constructor(t,e,n=0,i=2){super(t,e),this.isPointLight=!0,this.type="PointLight",this.distance=n,this.decay=i,this.shadow=new al}get power(){return this.intensity*4*Math.PI}set power(t){this.intensity=t/(4*Math.PI)}dispose(){super.dispose(),this.shadow.dispose()}copy(t,e){return super.copy(t,e),this.distance=t.distance,this.decay=t.decay,this.shadow=t.shadow.clone(),this}toJSON(t){let e=super.toJSON(t);return e.object.distance=this.distance,e.object.decay=this.decay,e.object.shadow=this.shadow.toJSON(),e}},Zs=class extends Xs{constructor(t=-1,e=1,n=1,i=-1,r=.1,a=2e3){super(),this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=t,this.right=e,this.top=n,this.bottom=i,this.near=r,this.far=a,this.updateProjectionMatrix()}copy(t,e){return super.copy(t,e),this.left=t.left,this.right=t.right,this.top=t.top,this.bottom=t.bottom,this.near=t.near,this.far=t.far,this.zoom=t.zoom,this.view=t.view===null?null:Object.assign({},t.view),this}setViewOffset(t,e,n,i,r,a){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=t,this.view.fullHeight=e,this.view.offsetX=n,this.view.offsetY=i,this.view.width=r,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let t=(this.right-this.left)/(2*this.zoom),e=(this.top-this.bottom)/(2*this.zoom),n=(this.right+this.left)/2,i=(this.top+this.bottom)/2,r=n-t,a=n+t,o=i+e,l=i-e;if(this.view!==null&&this.view.enabled){let c=(this.right-this.left)/this.view.fullWidth/this.zoom,u=(this.top-this.bottom)/this.view.fullHeight/this.zoom;r+=c*this.view.offsetX,a=r+c*this.view.width,o-=u*this.view.offsetY,l=o-u*this.view.height}this.projectionMatrix.makeOrthographic(r,a,o,l,this.near,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(t){let e=super.toJSON(t);return e.object.zoom=this.zoom,e.object.left=this.left,e.object.right=this.right,e.object.top=this.top,e.object.bottom=this.bottom,e.object.near=this.near,e.object.far=this.far,this.view!==null&&(e.object.view=Object.assign({},this.view)),e}},ol=class extends rs{constructor(){super(new Zs(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}},as=class extends Ei{constructor(t,e){super(t,e),this.isDirectionalLight=!0,this.type="DirectionalLight",this.position.copy(Ae.DEFAULT_UP),this.updateMatrix(),this.target=new Ae,this.shadow=new ol}dispose(){super.dispose(),this.shadow.dispose()}copy(t){return super.copy(t),this.target=t.target.clone(),this.shadow=t.shadow.clone(),this}toJSON(t){let e=super.toJSON(t);return e.object.shadow=this.shadow.toJSON(),e.object.target=this.target.uuid,e}};var Ji=-90,Qi=1,os=class extends Ae{constructor(t,e,n){super(),this.type="CubeCamera",this.renderTarget=n,this.coordinateSystem=null,this.activeMipmapLevel=0;let i=new ze(Ji,Qi,t,e);i.layers=this.layers,this.add(i);let r=new ze(Ji,Qi,t,e);r.layers=this.layers,this.add(r);let a=new ze(Ji,Qi,t,e);a.layers=this.layers,this.add(a);let o=new ze(Ji,Qi,t,e);o.layers=this.layers,this.add(o);let l=new ze(Ji,Qi,t,e);l.layers=this.layers,this.add(l);let c=new ze(Ji,Qi,t,e);c.layers=this.layers,this.add(c)}updateCoordinateSystem(){let t=this.coordinateSystem,e=this.children.concat(),[n,i,r,a,o,l]=e;for(let c of e)this.remove(c);if(t===fn)n.up.set(0,1,0),n.lookAt(1,0,0),i.up.set(0,1,0),i.lookAt(-1,0,0),r.up.set(0,0,-1),r.lookAt(0,1,0),a.up.set(0,0,1),a.lookAt(0,-1,0),o.up.set(0,1,0),o.lookAt(0,0,1),l.up.set(0,1,0),l.lookAt(0,0,-1);else if(t===es)n.up.set(0,-1,0),n.lookAt(-1,0,0),i.up.set(0,-1,0),i.lookAt(1,0,0),r.up.set(0,0,1),r.lookAt(0,1,0),a.up.set(0,0,-1),a.lookAt(0,-1,0),o.up.set(0,-1,0),o.lookAt(0,0,1),l.up.set(0,-1,0),l.lookAt(0,0,-1);else throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+t);for(let c of e)this.add(c),c.updateMatrixWorld()}update(t,e){this.parent===null&&this.updateMatrixWorld();let{renderTarget:n,activeMipmapLevel:i}=this;this.coordinateSystem!==t.coordinateSystem&&(this.coordinateSystem=t.coordinateSystem,this.updateCoordinateSystem());let[r,a,o,l,c,u]=this.children,f=t.getRenderTarget(),d=t.getActiveCubeFace(),h=t.getActiveMipmapLevel(),g=t.xr.enabled;t.xr.enabled=!1;let y=n.texture.mipmapsAutoUpdate;n.texture.mipmapsAutoUpdate=!1;let p=!1;t.isWebGLRenderer===!0?p=t.state.buffers.depth.getReversed():p=t.reversedDepthBuffer,t.setRenderTarget(n,0,i),p&&t.autoClear===!1&&t.clearDepth(),t.render(e,r),t.setRenderTarget(n,1,i),p&&t.autoClear===!1&&t.clearDepth(),t.render(e,a),t.setRenderTarget(n,2,i),p&&t.autoClear===!1&&t.clearDepth(),t.render(e,o),t.setRenderTarget(n,3,i),p&&t.autoClear===!1&&t.clearDepth(),t.render(e,l),t.setRenderTarget(n,4,i),p&&t.autoClear===!1&&t.clearDepth(),t.render(e,c),n.texture.mipmapsAutoUpdate=y,t.setRenderTarget(n,5,i),p&&t.autoClear===!1&&t.clearDepth(),t.render(e,u),t.setRenderTarget(f,d,h),t.xr.enabled=g,n.texture.needsPMREMUpdate=!0}},ma=class extends ze{constructor(t=[]){super(),this.isArrayCamera=!0,this.isMultiViewCamera=!1,this.cameras=t,this.perCameraFrustumCulled=!1}};var Ul="\\[\\]\\.:\\/",vd=new RegExp("["+Ul+"]","g"),Ol="[^"+Ul+"]",Md="[^"+Ul.replace("\\.","")+"]",Sd=/((?:WC+[\/:])*)/.source.replace("WC",Ol),bd=/(WCOD+)?/.source.replace("WCOD",Md),wd=/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",Ol),Td=/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",Ol),Ed=new RegExp("^"+Sd+bd+wd+Td+"$"),Ad=["material","materials","bones","map"],ll=class{constructor(t,e,n){let i=n||me.parseTrackName(e);this._targetGroup=t,this._bindings=t.subscribe_(e,i)}getValue(t,e){this.bind();let n=this._targetGroup.nCachedObjects_,i=this._bindings[n];i!==void 0&&i.getValue(t,e)}setValue(t,e){let n=this._bindings;for(let i=this._targetGroup.nCachedObjects_,r=n.length;i!==r;++i)n[i].setValue(t,e)}bind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,n=t.length;e!==n;++e)t[e].bind()}unbind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,n=t.length;e!==n;++e)t[e].unbind()}},me=class s{constructor(t,e,n){this.path=e,this.parsedPath=n||s.parseTrackName(e),this.node=s.findNode(t,this.parsedPath.nodeName),this.rootNode=t,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(t,e,n){return t&&t.isAnimationObjectGroup?new s.Composite(t,e,n):new s(t,e,n)}static sanitizeNodeName(t){return t.replace(/\s/g,"_").replace(vd,"")}static parseTrackName(t){let e=Ed.exec(t);if(e===null)throw new Error("THREE.PropertyBinding: Cannot parse trackName: "+t);let n={nodeName:e[2],objectName:e[3],objectIndex:e[4],propertyName:e[5],propertyIndex:e[6]},i=n.nodeName&&n.nodeName.lastIndexOf(".");if(i!==void 0&&i!==-1){let r=n.nodeName.substring(i+1);Ad.indexOf(r)!==-1&&(n.nodeName=n.nodeName.substring(0,i),n.objectName=r)}if(n.propertyName===null||n.propertyName.length===0)throw new Error("THREE.PropertyBinding: can not parse propertyName from trackName: "+t);return n}static findNode(t,e){if(e===void 0||e===""||e==="."||e===-1||e===t.name||e===t.uuid)return t;if(t.skeleton){let n=t.skeleton.getBoneByName(e);if(n!==void 0)return n}if(t.children){let n=function(r){for(let a=0;a<r.length;a++){let o=r[a];if(o.name===e||o.uuid===e)return o;let l=n(o.children);if(l)return l}return null},i=n(t.children);if(i)return i}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(t,e){t[e]=this.targetObject[this.propertyName]}_getValue_array(t,e){let n=this.resolvedProperty;for(let i=0,r=n.length;i!==r;++i)t[e++]=n[i]}_getValue_arrayElement(t,e){t[e]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(t,e){this.resolvedProperty.toArray(t,e)}_setValue_direct(t,e){this.targetObject[this.propertyName]=t[e]}_setValue_direct_setNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(t,e){let n=this.resolvedProperty;for(let i=0,r=n.length;i!==r;++i)n[i]=t[e++]}_setValue_array_setNeedsUpdate(t,e){let n=this.resolvedProperty;for(let i=0,r=n.length;i!==r;++i)n[i]=t[e++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(t,e){let n=this.resolvedProperty;for(let i=0,r=n.length;i!==r;++i)n[i]=t[e++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(t,e){this.resolvedProperty[this.propertyIndex]=t[e]}_setValue_arrayElement_setNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(t,e){this.resolvedProperty.fromArray(t,e)}_setValue_fromArray_setNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(t,e){this.bind(),this.getValue(t,e)}_setValue_unbound(t,e){this.bind(),this.setValue(t,e)}bind(){let t=this.node,e=this.parsedPath,n=e.objectName,i=e.propertyName,r=e.propertyIndex;if(t||(t=s.findNode(this.rootNode,e.nodeName),this.node=t),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!t){Nt("PropertyBinding: No target node found for track: "+this.path+".");return}if(n){let c=e.objectIndex;switch(n){case"materials":if(!t.material){Ot("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.materials){Ot("PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",this);return}t=t.material.materials;break;case"bones":if(!t.skeleton){Ot("PropertyBinding: Can not bind to bones as node does not have a skeleton.",this);return}t=t.skeleton.bones;for(let u=0;u<t.length;u++)if(t[u].name===c){c=u;break}break;case"map":if("map"in t){t=t.map;break}if(!t.material){Ot("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.map){Ot("PropertyBinding: Can not bind to material.map as node.material does not have a map.",this);return}t=t.material.map;break;default:if(t[n]===void 0){Ot("PropertyBinding: Can not bind to objectName of node undefined.",this);return}t=t[n]}if(c!==void 0){if(t[c]===void 0){Ot("PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",this,t);return}t=t[c]}}let a=t[i];if(a===void 0){let c=e.nodeName;Ot("PropertyBinding: Trying to update property for track: "+c+"."+i+" but it wasn't found.",t);return}let o=this.Versioning.None;this.targetObject=t,t.isMaterial===!0?o=this.Versioning.NeedsUpdate:t.isObject3D===!0&&(o=this.Versioning.MatrixWorldNeedsUpdate);let l=this.BindingType.Direct;if(r!==void 0){if(i==="morphTargetInfluences"){if(!t.geometry){Ot("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",this);return}if(!t.geometry.morphAttributes){Ot("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",this);return}t.morphTargetDictionary[r]!==void 0&&(r=t.morphTargetDictionary[r])}l=this.BindingType.ArrayElement,this.resolvedProperty=a,this.propertyIndex=r}else a.fromArray!==void 0&&a.toArray!==void 0?(l=this.BindingType.HasFromToArray,this.resolvedProperty=a):Array.isArray(a)?(l=this.BindingType.EntireArray,this.resolvedProperty=a):this.propertyName=i;this.getValue=this.GetterByBindingType[l],this.setValue=this.SetterByBindingTypeAndVersioning[l][o]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};me.Composite=ll;me.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3};me.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2};me.prototype.GetterByBindingType=[me.prototype._getValue_direct,me.prototype._getValue_array,me.prototype._getValue_arrayElement,me.prototype._getValue_toArray];me.prototype.SetterByBindingTypeAndVersioning=[[me.prototype._setValue_direct,me.prototype._setValue_direct_setNeedsUpdate,me.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[me.prototype._setValue_array,me.prototype._setValue_array_setNeedsUpdate,me.prototype._setValue_array_setMatrixWorldNeedsUpdate],[me.prototype._setValue_arrayElement,me.prototype._setValue_arrayElement_setNeedsUpdate,me.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[me.prototype._setValue_fromArray,me.prototype._setValue_fromArray_setNeedsUpdate,me.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];var kg=new Float32Array(1);var Vl=class Vl{constructor(t,e,n,i){this.elements=[1,0,0,1],t!==void 0&&this.set(t,e,n,i)}identity(){return this.set(1,0,0,1),this}fromArray(t,e=0){for(let n=0;n<4;n++)this.elements[n]=t[n+e];return this}set(t,e,n,i){let r=this.elements;return r[0]=t,r[2]=e,r[1]=n,r[3]=i,this}};Vl.prototype.isMatrix2=!0;var cl=Vl;function Bl(s,t,e,n){let i=Rd(n);switch(e){case Al:return s*t;case ba:return s*t/i.components*i.byteLength;case wa:return s*t/i.components*i.byteLength;case hi:return s*t*2/i.components*i.byteLength;case Ta:return s*t*2/i.components*i.byteLength;case Rl:return s*t*3/i.components*i.byteLength;case wn:return s*t*4/i.components*i.byteLength;case Ea:return s*t*4/i.components*i.byteLength;case Qs:case js:return Math.floor((s+3)/4)*Math.floor((t+3)/4)*8;case tr:case er:return Math.floor((s+3)/4)*Math.floor((t+3)/4)*16;case Ra:case Pa:return Math.max(s,16)*Math.max(t,8)/4;case Aa:case Ca:return Math.max(s,8)*Math.max(t,8)/2;case Ia:case La:case Na:case Fa:return Math.floor((s+3)/4)*Math.floor((t+3)/4)*8;case Da:case nr:case Ua:return Math.floor((s+3)/4)*Math.floor((t+3)/4)*16;case Oa:return Math.floor((s+3)/4)*Math.floor((t+3)/4)*16;case Ba:return Math.floor((s+4)/5)*Math.floor((t+3)/4)*16;case ka:return Math.floor((s+4)/5)*Math.floor((t+4)/5)*16;case za:return Math.floor((s+5)/6)*Math.floor((t+4)/5)*16;case Ga:return Math.floor((s+5)/6)*Math.floor((t+5)/6)*16;case Ha:return Math.floor((s+7)/8)*Math.floor((t+4)/5)*16;case Va:return Math.floor((s+7)/8)*Math.floor((t+5)/6)*16;case Wa:return Math.floor((s+7)/8)*Math.floor((t+7)/8)*16;case qa:return Math.floor((s+9)/10)*Math.floor((t+4)/5)*16;case Xa:return Math.floor((s+9)/10)*Math.floor((t+5)/6)*16;case Ya:return Math.floor((s+9)/10)*Math.floor((t+7)/8)*16;case Ka:return Math.floor((s+9)/10)*Math.floor((t+9)/10)*16;case Za:return Math.floor((s+11)/12)*Math.floor((t+9)/10)*16;case $a:return Math.floor((s+11)/12)*Math.floor((t+11)/12)*16;case Ja:case Qa:case ja:return Math.ceil(s/4)*Math.ceil(t/4)*16;case to:case eo:return Math.ceil(s/4)*Math.ceil(t/4)*8;case ir:case no:return Math.ceil(s/4)*Math.ceil(t/4)*16}throw new Error(`Unable to determine texture byte length for ${e} format.`)}function Rd(s){switch(s){case nn:case bl:return{byteLength:1,components:1};case us:case wl:case bn:return{byteLength:2,components:1};case Ma:case Sa:return{byteLength:2,components:4};case Sn:case va:case mn:return{byteLength:4,components:1};case Tl:case El:return{byteLength:4,components:3}}throw new Error(`THREE.TextureUtils: Unknown texture type ${s}.`)}typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:"187"}}));typeof window<"u"&&(window.__THREE__?Nt("WARNING: Multiple instances of Three.js being imported."):window.__THREE__="187");function eu(){let s=null,t=!1,e=null,n=null;function i(r,a){n=s.requestAnimationFrame(i),e(r,a)}return{start:function(){t!==!0&&e!==null&&s!==null&&(n=s.requestAnimationFrame(i),t=!0)},stop:function(){s!==null&&s.cancelAnimationFrame(n),t=!1},setAnimationLoop:function(r){e=r},setContext:function(r){s=r}}}function Pd(s){let t=new WeakMap;function e(o,l){let c=o.array,u=o.usage,f=c.byteLength,d=s.createBuffer();s.bindBuffer(l,d),s.bufferData(l,c,u),o.onUploadCallback();let h;if(c instanceof Float32Array)h=s.FLOAT;else if(typeof Float16Array<"u"&&c instanceof Float16Array)h=s.HALF_FLOAT;else if(c instanceof Uint16Array)o.isFloat16BufferAttribute?h=s.HALF_FLOAT:h=s.UNSIGNED_SHORT;else if(c instanceof Int16Array)h=s.SHORT;else if(c instanceof Uint32Array)h=s.UNSIGNED_INT;else if(c instanceof Int32Array)h=s.INT;else if(c instanceof Int8Array)h=s.BYTE;else if(c instanceof Uint8Array)h=s.UNSIGNED_BYTE;else if(c instanceof Uint8ClampedArray)h=s.UNSIGNED_BYTE;else throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: "+c);return{buffer:d,type:h,bytesPerElement:c.BYTES_PER_ELEMENT,version:o.version,size:f}}function n(o,l,c){let u=l.array,f=l.updateRanges;if(s.bindBuffer(c,o),f.length===0)s.bufferSubData(c,0,u);else{f.sort((h,g)=>h.start-g.start);let d=0;for(let h=1;h<f.length;h++){let g=f[d],y=f[h];y.start<=g.start+g.count+1?g.count=Math.max(g.count,y.start+y.count-g.start):(++d,f[d]=y)}f.length=d+1;for(let h=0,g=f.length;h<g;h++){let y=f[h];s.bufferSubData(c,y.start*u.BYTES_PER_ELEMENT,u,y.start,y.count)}l.clearUpdateRanges()}l.onUploadCallback()}function i(o){return o.isInterleavedBufferAttribute&&(o=o.data),t.get(o)}function r(o){o.isInterleavedBufferAttribute&&(o=o.data);let l=t.get(o);l&&(s.deleteBuffer(l.buffer),t.delete(o))}function a(o,l){if(o.isInterleavedBufferAttribute&&(o=o.data),o.isGLBufferAttribute){let u=t.get(o);(!u||u.version<o.version)&&t.set(o,{buffer:o.buffer,type:o.type,bytesPerElement:o.elementSize,version:o.version});return}let c=t.get(o);if(c===void 0)t.set(o,e(o,l));else if(c.version<o.version){if(c.size!==o.array.byteLength)throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");n(c.buffer,o,l),c.version=o.version}}return{get:i,remove:r,update:a}}var Id=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,Ld=`#ifdef USE_ALPHAHASH
	const float ALPHA_HASH_SCALE = 0.05;
	float hash2D( vec2 value ) {
		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );
	}
	float hash3D( vec3 value ) {
		return hash2D( vec2( hash2D( value.xy ), value.z ) );
	}
	float getAlphaHashThreshold( vec3 position ) {
		float maxDeriv = max(
			length( dFdx( position.xyz ) ),
			length( dFdy( position.xyz ) )
		);
		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );
		vec2 pixScales = vec2(
			exp2( floor( log2( pixScale ) ) ),
			exp2( ceil( log2( pixScale ) ) )
		);
		vec2 alpha = vec2(
			hash3D( floor( pixScales.x * position.xyz ) ),
			hash3D( floor( pixScales.y * position.xyz ) )
		);
		float lerpFactor = fract( log2( pixScale ) );
		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;
		float a = min( lerpFactor, 1.0 - lerpFactor );
		vec3 cases = vec3(
			x * x / ( 2.0 * a * ( 1.0 - a ) ),
			( x - 0.5 * a ) / ( 1.0 - a ),
			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )
		);
		float threshold = ( x < ( 1.0 - a ) )
			? ( ( x < a ) ? cases.x : cases.y )
			: cases.z;
		return clamp( threshold , 1.0e-6, 1.0 );
	}
#endif`,Dd=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,Nd=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,Fd=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,Ud=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,Od=`#ifdef USE_AOMAP
	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
	reflectedLight.indirectDiffuse *= ambientOcclusion;
	#if defined( USE_CLEARCOAT ) 
		clearcoatSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_SHEEN ) 
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		reflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
	#endif
#endif`,Bd=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,kd=`#ifdef USE_BATCHING
	#if ! defined( GL_ANGLE_multi_draw )
	#define gl_DrawID _gl_DrawID
	uniform int _gl_DrawID;
	#endif
	uniform highp sampler2D batchingTexture;
	uniform highp usampler2D batchingIdTexture;
	mat4 getBatchingMatrix( const in float i ) {
		int size = textureSize( batchingTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
	float getIndirectIndex( const in int i ) {
		int size = textureSize( batchingIdTexture, 0 ).x;
		int x = i % size;
		int y = i / size;
		return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );
	}
#endif
#ifdef USE_BATCHING_COLOR
	uniform sampler2D batchingColorTexture;
	vec4 getBatchingColor( const in float i ) {
		int size = textureSize( batchingColorTexture, 0 ).x;
		int j = int( i );
		int x = j % size;
		int y = j / size;
		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 );
	}
#endif`,zd=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,Gd=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,Hd=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,Vd=`float G_BlinnPhong_Implicit( ) {
	return 0.25;
}
float D_BlinnPhong( const in float shininess, const in float dotNH ) {
	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );
}
vec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( specularColor, 1.0, dotVH );
	float G = G_BlinnPhong_Implicit( );
	float D = D_BlinnPhong( shininess, dotNH );
	return F * ( G * D );
} // validated`,Wd=`#ifdef USE_IRIDESCENCE
	const mat3 XYZ_TO_REC709 = mat3(
		 3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);
	vec3 Fresnel0ToIor( vec3 fresnel0 ) {
		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );
	}
	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );
	}
	float IorToFresnel0( float transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));
	}
	vec3 evalSensitivity( float OPD, vec3 shift ) {
		float phase = 2.0 * PI * OPD * 1.0e-9;
		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );
		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );
		xyz /= 1.0685e-7;
		vec3 rgb = XYZ_TO_REC709 * xyz;
		return rgb;
	}
	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {
		vec3 I;
		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );
		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {
			return vec3( 1.0 );
		}
		float cosTheta2 = sqrt( cosTheta2Sq );
		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );
		float R12 = F_Schlick( R0, 1.0, cosTheta1 );
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIOR < outsideIOR ) phi12 = PI;
		float phi21 = PI - phi12;
		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );
		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;
		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;
		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;
		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );
		vec3 C0 = R12 + Rs;
		I = C0;
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {
			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;
		}
		return max( I, vec3( 0.0 ) );
	}
#endif`,qd=`#ifdef USE_BUMPMAP
	uniform sampler2D bumpMap;
	uniform float bumpScale;
	vec2 dHdxy_fwd() {
		vec2 dSTdx = dFdx( vBumpMapUv );
		vec2 dSTdy = dFdy( vBumpMapUv );
		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;
		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;
		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;
		return vec2( dBx, dBy );
	}
	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );
		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
		vec3 vN = surf_norm;
		vec3 R1 = cross( vSigmaY, vN );
		vec3 R2 = cross( vN, vSigmaX );
		float fDet = dot( vSigmaX, R1 ) * faceDirection;
		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
		return normalize( abs( fDet ) * surf_norm - vGrad );
	}
#endif`,Xd=`#if NUM_CLIPPING_PLANES > 0
	vec4 plane;
	#ifdef ALPHA_TO_COVERAGE
		float distanceToPlane, distanceGradient;
		float clipOpacity = 1.0;
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
			distanceGradient = fwidth( distanceToPlane ) / 2.0;
			clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			if ( clipOpacity == 0.0 ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			float unionClipOpacity = 1.0;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
				distanceGradient = fwidth( distanceToPlane ) / 2.0;
				unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			}
			#pragma unroll_loop_end
			clipOpacity *= 1.0 - unionClipOpacity;
		#endif
		diffuseColor.a *= clipOpacity;
		if ( diffuseColor.a == 0.0 ) discard;
	#else
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			bool clipped = true;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
			}
			#pragma unroll_loop_end
			if ( clipped ) discard;
		#endif
	#endif
#endif`,Yd=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,Kd=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,Zd=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,$d=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`,Jd=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`,Qd=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,jd=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	vColor = vec4( 1.0 );
#endif
#ifdef USE_COLOR_ALPHA
	vColor *= color;
#elif defined( USE_COLOR )
	vColor.rgb *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.rgb *= instanceColor.rgb;
#endif
#ifdef USE_BATCHING_COLOR
	vColor *= getBatchingColor( getIndirectIndex( gl_DrawID ) );
#endif`,tf=`#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
	const highp float a = 12.9898, b = 78.233, c = 43758.5453;
	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
	return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
	float precisionSafeLength( vec3 v ) { return length( v ); }
#else
	float precisionSafeLength( vec3 v ) {
		float maxComponent = max3( abs( v ) );
		return length( v / maxComponent ) * maxComponent;
	}
#endif
struct IncidentLight {
	vec3 color;
	vec3 direction;
	bool visible;
};
struct ReflectedLight {
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
	varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
#define inverseTransformDirection transformDirectionByInverseViewMatrix
vec3 transformNormalByInverseViewMatrix( in vec3 normal, in mat4 viewMatrix ) {
	return normalize( ( vec4( normal, 0.0 ) * viewMatrix ).xyz );
}
vec3 transformDirectionByInverseViewMatrix( in vec3 dir, in mat4 viewMatrix ) {
	return normalize( ( vec4( dir, 0.0 ) * viewMatrix ).xyz );
}
bool isPerspectiveMatrix( mat4 m ) {
	return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
	return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
	return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated`,ef=`vec3 transformedNormal = objectNormal;
#ifdef USE_TANGENT
	vec3 transformedTangent = objectTangent;
#endif
#ifdef USE_BATCHING
	mat3 bm = mat3( batchingMatrix );
	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );
	transformedNormal = bm * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = bm * transformedTangent;
	#endif
#endif
#ifdef USE_INSTANCING
	mat3 im = mat3( instanceMatrix );
	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );
	transformedNormal = im * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = im * transformedTangent;
	#endif
#endif
transformedNormal = normalMatrix * transformedNormal;
#ifdef FLIP_SIDED
	transformedNormal = - transformedNormal;
#endif
#ifdef USE_TANGENT
	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;
#endif`,nf=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,sf=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,rf=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,af=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,of="gl_FragColor = linearToOutputTexel( gl_FragColor );",lf=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,cf=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vec3 cameraToFrag;
		if ( isOrthographic ) {
			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToFrag = normalize( vWorldPosition - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vec3 reflectVec = reflect( cameraToFrag, worldNormal );
		#else
			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
		#endif
	#else
		vec3 reflectVec = vReflect;
	#endif
	#ifdef ENVMAP_TYPE_CUBE
		vec4 envColor = textureCube( envMap, envMapRotation * reflectVec );
		#ifdef ENVMAP_BLENDING_MULTIPLY
			outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_MIX )
			outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_ADD )
			outgoingLight += envColor.xyz * specularStrength * reflectivity;
		#endif
	#endif
#endif`,hf=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	uniform samplerCube envMap;
	#ifdef ENVMAP_TYPE_PMREM
		float roughnessToMip( const in float roughness ) {
			float r = clamp( roughness, 0.0, 1.0 );
			return ENVMAP_MAX_LOD * r * ( 2.0 - r );
		}
	#endif
#endif`,uf=`#ifdef USE_ENVMAP
	uniform float reflectivity;
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		varying vec3 vWorldPosition;
		uniform float refractionRatio;
	#else
		varying vec3 vReflect;
	#endif
#endif`,df=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,ff=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vWorldPosition = worldPosition.xyz;
	#else
		vec3 cameraToVertex;
		if ( isOrthographic ) {
			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vReflect = reflect( cameraToVertex, worldNormal );
		#else
			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
		#endif
	#endif
#endif`,pf=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,mf=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,gf=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,xf=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,_f=`#ifdef USE_GRADIENTMAP
	uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
	float dotNL = dot( normal, lightDirection );
	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
	#ifdef USE_GRADIENTMAP
		return vec3( texture2D( gradientMap, coord ).r );
	#else
		vec2 fw = fwidth( coord ) * 0.5;
		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
	#endif
}`,yf=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,vf=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,Mf=`varying vec3 vViewPosition;
struct LambertMaterial {
	vec3 diffuseColor;
	float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,Sf=`uniform bool receiveShadow;
uniform vec3 ambientLightColor;
#if defined( USE_LIGHT_PROBES )
	uniform vec3 lightProbe[ 9 ];
#endif
vec3 shGetIrradianceAt( in vec3 normal, in vec3 shCoefficients[ 9 ] ) {
	float x = normal.x, y = normal.y, z = normal.z;
	vec3 result = shCoefficients[ 0 ] * 0.886227;
	result += shCoefficients[ 1 ] * 2.0 * 0.511664 * y;
	result += shCoefficients[ 2 ] * 2.0 * 0.511664 * z;
	result += shCoefficients[ 3 ] * 2.0 * 0.511664 * x;
	result += shCoefficients[ 4 ] * 2.0 * 0.429043 * x * y;
	result += shCoefficients[ 5 ] * 2.0 * 0.429043 * y * z;
	result += shCoefficients[ 6 ] * ( 0.743125 * z * z - 0.247708 );
	result += shCoefficients[ 7 ] * 2.0 * 0.429043 * x * z;
	result += shCoefficients[ 8 ] * 0.429043 * ( x * x - y * y );
	return result;
}
vec3 getLightProbeIrradiance( const in vec3 lightProbe[ 9 ], const in vec3 normal ) {
	vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec3 irradiance = shGetIrradianceAt( worldNormal, lightProbe );
	return irradiance;
}
vec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {
	vec3 irradiance = ambientLightColor;
	return irradiance;
}
float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );
	if ( cutoffDistance > 0.0 ) {
		distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );
	}
	return distanceFalloff;
}
float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {
	return smoothstep( coneCosine, penumbraCosine, angleCosine );
}
#if NUM_SUN_LIGHTS > 0
	struct SunLight {
		vec3 direction;
		vec3 color;
	};
	uniform SunLight sunLights[ NUM_SUN_LIGHTS ];
	void getSunLightInfo( const in SunLight sunLight, out IncidentLight light ) {
		light.color = sunLight.color;
		light.direction = sunLight.direction;
		light.visible = true;
	}
#endif
#if NUM_DIR_LIGHTS > 0
	struct DirectionalLight {
		vec3 direction;
		vec3 color;
	};
	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {
		light.color = directionalLight.color;
		light.direction = directionalLight.direction;
		light.visible = true;
	}
#endif
#if NUM_POINT_LIGHTS > 0
	struct PointLight {
		vec3 position;
		vec3 color;
		float distance;
		float decay;
	};
	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = pointLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float lightDistance = length( lVector );
		light.color = pointLight.color;
		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
		light.visible = ( light.color != vec3( 0.0 ) );
	}
#endif
#if NUM_SPOT_LIGHTS > 0
	struct SpotLight {
		vec3 position;
		vec3 direction;
		vec3 color;
		float distance;
		float decay;
		float coneCos;
		float penumbraCos;
	};
	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = spotLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float angleCos = dot( light.direction, spotLight.direction );
		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );
		if ( spotAttenuation > 0.0 ) {
			float lightDistance = length( lVector );
			light.color = spotLight.color * spotAttenuation;
			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );
			light.visible = ( light.color != vec3( 0.0 ) );
		} else {
			light.color = vec3( 0.0 );
			light.visible = false;
		}
	}
#endif
#if NUM_RECT_AREA_LIGHTS > 0
	struct RectAreaLight {
		vec3 color;
		vec3 position;
		vec3 halfWidth;
		vec3 halfHeight;
	};
	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;
	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
#endif
#if NUM_HEMI_LIGHTS > 0
	struct HemisphereLight {
		vec3 direction;
		vec3 skyColor;
		vec3 groundColor;
	};
	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {
		float dotNL = dot( normal, hemiLight.direction );
		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;
		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );
		return irradiance;
	}
#endif
#include <lightprobes_pars_fragment>`,bf=`#ifdef USE_ENVMAP
	vec3 getIBLIrradiance( const in vec3 normal ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * worldNormal, ENVMAP_MAX_LOD );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, pow4( roughness ) ) );
			reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_RETROREFLECTION
		vec3 getIBLRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
			#ifdef ENVMAP_TYPE_PMREM
				vec3 retroVec = normalize( mix( viewDir, normal, pow4( roughness ) ) );
				retroVec = transformDirectionByInverseViewMatrix( retroVec, viewMatrix );
				vec4 envMapColor = textureLod( envMap, envMapRotation * retroVec, roughnessToMip( roughness ) );
				return envMapColor.rgb * envMapIntensity;
			#else
				return vec3( 0.0 );
			#endif
		}
	#endif
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_PMREM
				vec3 bentNormal = cross( bitangent, viewDir );
				bentNormal = normalize( cross( bentNormal, bitangent ) );
				bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
				return getIBLRadiance( viewDir, bentNormal, roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
		#ifdef USE_RETROREFLECTION
			vec3 getIBLAnisotropyRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
				#ifdef ENVMAP_TYPE_PMREM
					vec3 bentNormal = cross( bitangent, viewDir );
					bentNormal = normalize( cross( bentNormal, bitangent ) );
					bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
					return getIBLRetroRadiance( viewDir, bentNormal, roughness );
				#else
					return vec3( 0.0 );
				#endif
			}
		#endif
	#endif
#endif`,wf=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,Tf=`varying vec3 vViewPosition;
struct ToonMaterial {
	vec3 diffuseColor;
};
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Toon
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,Ef=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,Af=`varying vec3 vViewPosition;
struct BlinnPhongMaterial {
	vec3 diffuseColor;
	vec3 specularColor;
	float specularShininess;
	float specularStrength;
};
void RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
}
void RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_BlinnPhong
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,Rf=`PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.diffuseContribution = diffuseColor.rgb * ( 1.0 - metalnessFactor );
material.metalness = metalnessFactor;
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.045 );
material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef USE_DIFFUSE_ROUGHNESS
	float diffuseRoughnessFactor = diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		diffuseRoughnessFactor *= texture2D( diffuseRoughnessMap, vDiffuseRoughnessMapUv ).r;
	#endif
	material.diffuseRoughness = saturate( diffuseRoughnessFactor );
#endif
#ifdef IOR
	material.ior = ior;
	#ifdef USE_SPECULAR
		float specularIntensityFactor = specularIntensity;
		vec3 specularColorFactor = specularColor;
		#ifdef USE_SPECULAR_COLORMAP
			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;
		#endif
		#ifdef USE_SPECULAR_INTENSITYMAP
			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;
		#endif
		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );
	#else
		float specularIntensityFactor = 1.0;
		vec3 specularColorFactor = vec3( 1.0 );
		material.specularF90 = 1.0;
	#endif
	material.specularColor = min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor;
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = vec3( 0.04 );
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
	material.specularF90 = 1.0;
#endif
#ifdef USE_CLEARCOAT
	material.clearcoat = clearcoat;
	material.clearcoatRoughness = clearcoatRoughness;
	material.clearcoatF0 = vec3( 0.04 );
	material.clearcoatF90 = 1.0;
	#ifdef USE_CLEARCOATMAP
		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;
	#endif
	#ifdef USE_CLEARCOAT_ROUGHNESSMAP
		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;
	#endif
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.045 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_DISPERSION
	material.dispersion = dispersion;
#endif
#ifdef USE_RETROREFLECTION
	material.retroreflectivity = retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	material.iridescence = iridescence;
	material.iridescenceIOR = iridescenceIOR;
	#ifdef USE_IRIDESCENCEMAP
		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;
	#endif
	#ifdef USE_IRIDESCENCE_THICKNESSMAP
		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;
	#else
		material.iridescenceThickness = iridescenceThicknessMaximum;
	#endif
#endif
#ifdef USE_SHEEN
	material.sheenColor = sheenColor;
	#ifdef USE_SHEEN_COLORMAP
		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;
	#endif
	material.sheenRoughness = clamp( sheenRoughness, 0.0001, 1.0 );
	#ifdef USE_SHEEN_ROUGHNESSMAP
		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;
	#endif
#endif
#ifdef USE_ANISOTROPY
	#ifdef USE_ANISOTROPYMAP
		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );
		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;
		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;
	#else
		vec2 anisotropyV = anisotropyVector;
	#endif
	material.anisotropy = length( anisotropyV );
	if( material.anisotropy == 0.0 ) {
		anisotropyV = vec2( 1.0, 0.0 );
	} else {
		anisotropyV /= material.anisotropy;
		material.anisotropy = saturate( material.anisotropy );
	}
	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;
	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;
#endif`,Cf=`uniform sampler2D dfgLUT;
struct PhysicalMaterial {
	vec3 diffuseColor;
	vec3 diffuseContribution;
	vec3 specularColor;
	vec3 specularColorBlended;
	float roughness;
	float metalness;
	float specularF90;
	float dispersion;
	vec2 dfg;
	vec3 multiScatteringCompensation;
	#ifdef USE_DIFFUSE_ROUGHNESS
		float diffuseRoughness;
	#endif
	#ifdef USE_RETROREFLECTION
		float retroreflectivity;
	#endif
	#ifdef USE_CLEARCOAT
		float clearcoat;
		float clearcoatRoughness;
		vec3 clearcoatF0;
		float clearcoatF90;
	#endif
	#ifdef USE_IRIDESCENCE
		float iridescence;
		float iridescenceIOR;
		float iridescenceThickness;
		vec3 iridescenceFresnel;
		vec3 iridescenceF0Dielectric;
		vec3 iridescenceF0Metallic;
	#endif
	#ifdef USE_SHEEN
		vec3 sheenColor;
		float sheenRoughness;
	#endif
	#ifdef IOR
		float ior;
	#endif
	#ifdef USE_TRANSMISSION
		float transmission;
		float transmissionAlpha;
		float thickness;
		float attenuationDistance;
		vec3 attenuationColor;
	#endif
	#ifdef USE_ANISOTROPY
		float anisotropy;
		float alphaT;
		vec3 anisotropyT;
		vec3 anisotropyB;
	#endif
};
vec3 clearcoatSpecularDirect = vec3( 0.0 );
vec3 clearcoatSpecularIndirect = vec3( 0.0 );
vec3 sheenSpecularDirect = vec3( 0.0 );
vec3 sheenSpecularIndirect = vec3(0.0 );
vec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {
    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );
    float x2 = x * x;
    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );
    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );
}
#ifdef USE_DIFFUSE_ROUGHNESS
	const float EON_EPSILON = 1e-7;
	float FON_DirectionalAlbedo( const in float mu, const in float roughness, const in float A ) {
		float muComp = 1.0 - mu;
		float gOverPi = muComp * ( 0.0571085289 + muComp * ( 0.491881867 + muComp * ( - 0.332181442 + muComp * 0.0714429953 ) ) );
		return A * ( 1.0 + roughness * gOverPi );
	}
	vec3 BRDF_EON( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 diffuseColor, const in float roughness ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return BRDF_Lambert( rho );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float s = dot( lightDir, viewDir ) - dotNL * dotNV;
		float sOverT = ( s > 0.0 ) ? s / max( max( dotNL, dotNV ), EON_EPSILON ) : s;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		vec3 singleScatter = rho * RECIPROCAL_PI * A * ( 1.0 + roughness * sOverT );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		float albedoV = FON_DirectionalAlbedo( dotNV, roughness, A );
		float albedoL = FON_DirectionalAlbedo( dotNL, roughness, A );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		vec3 multiScatter = rhoMultiScatter * RECIPROCAL_PI
			* max( EON_EPSILON, 1.0 - albedoV )
			* max( EON_EPSILON, 1.0 - albedoL )
			/ max( EON_EPSILON, 1.0 - averageAlbedo );
		return singleScatter + multiScatter;
	}
	vec3 EON_DirectionalAlbedo( const in vec3 diffuseColor, const in float roughness, const in float dotNV ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return rho;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		float directionalAlbedo = FON_DirectionalAlbedo( dotNV, roughness, A );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		return rho * directionalAlbedo + rhoMultiScatter * ( 1.0 - directionalAlbedo );
	}
#endif
float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {
	float a2 = pow2( alpha );
	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );
	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );
	return 0.5 / max( gv + gl, EPSILON );
}
float D_GGX( const in float alpha, const in float dotNH ) {
	float a2 = pow2( alpha );
	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;
	return RECIPROCAL_PI * a2 / pow2( denom );
}
#ifdef USE_ANISOTROPY
	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {
		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );
		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );
		return 0.5 / max( gv + gl, EPSILON );
	}
	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {
		float a2 = alphaT * alphaB;
		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );
		highp float v2 = dot( v, v );
		float w2 = a2 / v2;
		return RECIPROCAL_PI * a2 * pow2 ( w2 );
	}
#endif
#ifdef USE_CLEARCOAT
	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {
		vec3 f0 = material.clearcoatF0;
		float f90 = material.clearcoatF90;
		float roughness = max( material.clearcoatRoughness, 0.045 );
		float alpha = pow2( roughness );
		vec3 halfDir = normalize( lightDir + viewDir );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float dotNH = saturate( dot( normal, halfDir ) );
		float dotVH = saturate( dot( viewDir, halfDir ) );
		vec3 F = F_Schlick( f0, f90, dotVH );
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
		return F * ( V * D );
	}
#endif
vec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 f0 = material.specularColorBlended;
	float f90 = material.specularF90;
	float roughness = max( material.roughness, 0.045 );
	float alpha = pow2( roughness );
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( f0, f90, dotVH );
	#ifdef USE_IRIDESCENCE
		F = mix( F, material.iridescenceFresnel, material.iridescence );
	#endif
	#ifdef USE_ANISOTROPY
		float dotTL = dot( material.anisotropyT, lightDir );
		float dotTV = dot( material.anisotropyT, viewDir );
		float dotTH = dot( material.anisotropyT, halfDir );
		float dotBL = dot( material.anisotropyB, lightDir );
		float dotBV = dot( material.anisotropyB, viewDir );
		float dotBH = dot( material.anisotropyB, halfDir );
		float alphaT = max( material.alphaT, alpha );
		float V = V_GGX_SmithCorrelated_Anisotropic( alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( alphaT, alpha, dotNH, dotTH, dotBH );
	#else
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
	#endif
	return F * ( V * D );
}
vec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {
	const float LUT_SIZE = 64.0;
	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;
	const float LUT_BIAS = 0.5 / LUT_SIZE;
	float dotNV = saturate( dot( N, V ) );
	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );
	uv = uv * LUT_SCALE + LUT_BIAS;
	return uv;
}
float LTC_ClippedSphereFormFactor( const in vec3 f ) {
	float l = length( f );
	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );
}
vec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {
	float x = dot( v1, v2 );
	float y = abs( x );
	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
	float b = 3.4175940 + ( 4.1616724 + y ) * y;
	float v = a / b;
	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
	return cross( v1, v2 ) * theta_sintheta;
}
vec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {
	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];
	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];
	vec3 lightNormal = cross( v1, v2 );
	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );
	vec3 T1, T2;
	T1 = normalize( V - N * dot( V, N ) );
	T2 = - cross( N, T1 );
	mat3 mat = mInv * transpose( mat3( T1, T2, N ) );
	vec3 coords[ 4 ];
	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );
	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );
	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );
	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );
	coords[ 0 ] = normalize( coords[ 0 ] );
	coords[ 1 ] = normalize( coords[ 1 ] );
	coords[ 2 ] = normalize( coords[ 2 ] );
	coords[ 3 ] = normalize( coords[ 3 ] );
	vec3 vectorFormFactor = vec3( 0.0 );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );
	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );
	return vec3( result );
}
#if defined( USE_SHEEN )
float D_Charlie( float roughness, float dotNH ) {
	float alpha = pow2( roughness );
	float invAlpha = 1.0 / alpha;
	float cos2h = dotNH * dotNH;
	float sin2h = max( 1.0 - cos2h, 0.0078125 );
	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );
}
float V_Neubelt( float dotNV, float dotNL ) {
	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );
}
vec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float D = D_Charlie( sheenRoughness, dotNH );
	float V = V_Neubelt( dotNV, dotNL );
	return sheenColor * ( D * V );
}
#endif
float IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	float r2 = roughness * roughness;
	float rInv = 1.0 / ( roughness + 0.1 );
	float a = -1.9362 + 1.0678 * roughness + 0.4573 * r2 - 0.8469 * rInv;
	float b = -0.6014 + 0.5538 * roughness - 0.4670 * r2 - 0.1255 * rInv;
	float DG = exp( a * dotNV + b );
	return saturate( DG );
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	vec2 fab = texture2D( dfgLUT, vec2( roughness, dotNV ) ).rg;
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec2 fab, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec2 fab, const in vec3 specularColor, const in float specularF90, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	#ifdef USE_IRIDESCENCE
		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );
	#else
		vec3 Fr = specularColor;
	#endif
	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;
	float Ess = fab.x + fab.y;
	float Ems = 1.0 - Ess;
	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );
	singleScatter += FssEss;
	multiScatter += Fms * Ems;
}
#if NUM_RECT_AREA_LIGHTS > 0
	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
		vec3 normal = geometryNormal;
		vec3 viewDir = geometryViewDir;
		vec3 position = geometryPosition;
		vec3 lightPos = rectAreaLight.position;
		vec3 halfWidth = rectAreaLight.halfWidth;
		vec3 halfHeight = rectAreaLight.halfHeight;
		vec3 lightColor = rectAreaLight.color;
		float roughness = material.roughness;
		vec3 rectCoords[ 4 ];
		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;
		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;
		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;
		vec2 uv = LTC_Uv( normal, viewDir, roughness );
		vec4 t1 = texture2D( ltc_1, uv );
		vec4 t2 = texture2D( ltc_2, uv );
		mat3 mInv = mat3(
			vec3( t1.x, 0, t1.y ),
			vec3(    0, 1,    0 ),
			vec3( t1.z, 0, t1.w )
		);
		vec3 fresnel = ( material.specularColorBlended * t2.x + ( material.specularF90 - material.specularColorBlended ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseContribution * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
		#ifdef USE_CLEARCOAT
			vec3 Ncc = geometryClearcoatNormal;
			vec2 uvClearcoat = LTC_Uv( Ncc, viewDir, material.clearcoatRoughness );
			vec4 t1Clearcoat = texture2D( ltc_1, uvClearcoat );
			vec4 t2Clearcoat = texture2D( ltc_2, uvClearcoat );
			mat3 mInvClearcoat = mat3(
				vec3( t1Clearcoat.x, 0, t1Clearcoat.y ),
				vec3(             0, 1,             0 ),
				vec3( t1Clearcoat.z, 0, t1Clearcoat.w )
			);
			vec3 fresnelClearcoat = material.clearcoatF0 * t2Clearcoat.x + ( material.clearcoatF90 - material.clearcoatF0 ) * t2Clearcoat.y;
			clearcoatSpecularDirect += lightColor * fresnelClearcoat * LTC_Evaluate( Ncc, viewDir, position, mInvClearcoat, rectCoords );
		#endif
	}
#endif
void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_CLEARCOAT
		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );
		vec3 ccIrradiance = dotNLcc * directLight.color;
		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );
	#endif
	#ifdef USE_SHEEN
 
 		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
 
 		float sheenAlbedoV = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
 		float sheenAlbedoL = IBLSheenBRDF( geometryNormal, directLight.direction, material.sheenRoughness );
 
 		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * max( sheenAlbedoV, sheenAlbedoL );
 
 		irradiance *= sheenEnergyComp;
 
 	#endif
	vec3 specularBRDF = BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );
	#ifdef USE_RETROREFLECTION
		vec3 retroViewDir = reflect( - geometryViewDir, geometryNormal );
		vec3 retroSpecularBRDF = BRDF_GGX( directLight.direction, retroViewDir, geometryNormal, material );
		specularBRDF = mix( specularBRDF, retroSpecularBRDF, saturate( material.retroreflectivity ) );
	#endif
	reflectedLight.directSpecular += irradiance * specularBRDF * material.multiScatteringCompensation;
	vec3 halfDir = normalize( directLight.direction + geometryViewDir );
	float dotVH = saturate( dot( geometryViewDir, halfDir ) );
	vec3 F = F_Schlick( material.specularColor, material.specularF90, dotVH );
	#ifdef USE_RETROREFLECTION
		vec3 retroHalfDir = normalize( directLight.direction + retroViewDir );
		float dotRetroVH = saturate( dot( retroViewDir, retroHalfDir ) );
		vec3 retroF = F_Schlick( material.specularColor, material.specularF90, dotRetroVH );
		F = mix( F, retroF, saturate( material.retroreflectivity ) );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		vec3 diffuseBRDF = BRDF_EON( directLight.direction, geometryViewDir, geometryNormal, material.diffuseColor, material.diffuseRoughness ) * ( 1.0 - material.metalness );
	#else
		vec3 diffuseBRDF = BRDF_Lambert( material.diffuseContribution );
	#endif
	reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 singleScattering = vec3( 0.0 );
	vec3 multiScattering = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScattering, multiScattering );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScattering, multiScattering );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		vec3 diffuseAlbedo = EON_DirectionalAlbedo( material.diffuseColor, material.diffuseRoughness, dotNV ) * ( 1.0 - material.metalness );
		vec3 diffuse = irradiance * RECIPROCAL_PI * diffuseAlbedo * ( 1.0 - singleScattering - multiScattering );
	#else
		vec3 diffuse = irradiance * BRDF_Lambert( material.diffuseContribution ) * ( 1.0 - singleScattering - multiScattering );
	#endif
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		sheenSpecularIndirect += irradiance * material.sheenColor * sheenAlbedo * RECIPROCAL_PI;
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		diffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectDiffuse += diffuse;
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 irradiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularIndirect += irradiance * material.sheenColor * IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness ) * RECIPROCAL_PI;
 	#endif
	vec3 singleScatteringDielectric = vec3( 0.0 );
	vec3 multiScatteringDielectric = vec3( 0.0 );
	vec3 singleScatteringMetallic = vec3( 0.0 );
	vec3 multiScatteringMetallic = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscatteringIridescence( material.dfg, material.diffuseColor, material.specularF90, material.iridescence, material.iridescenceF0Metallic, singleScatteringMetallic, multiScatteringMetallic );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscattering( material.dfg, material.diffuseColor, material.specularF90, singleScatteringMetallic, multiScatteringMetallic );
	#endif
	vec3 singleScattering = mix( singleScatteringDielectric, singleScatteringMetallic, material.metalness );
	vec3 multiScattering = mix( multiScatteringDielectric, multiScatteringMetallic, material.metalness );
	vec3 totalScatteringDielectric = singleScatteringDielectric + multiScatteringDielectric;
	#ifdef USE_DIFFUSE_ROUGHNESS
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		vec3 diffuse = EON_DirectionalAlbedo( material.diffuseColor, material.diffuseRoughness, dotNV ) * ( 1.0 - material.metalness ) * ( 1.0 - totalScatteringDielectric );
	#else
		vec3 diffuse = material.diffuseContribution * ( 1.0 - totalScatteringDielectric );
	#endif
	vec3 cosineWeightedIrradiance = irradiance * RECIPROCAL_PI;
	vec3 indirectSpecular = radiance * singleScattering;
	indirectSpecular += multiScattering * cosineWeightedIrradiance;
	vec3 indirectDiffuse = diffuse * cosineWeightedIrradiance;
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		indirectSpecular *= sheenEnergyComp;
		indirectDiffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectSpecular += indirectSpecular;
	reflectedLight.indirectDiffuse += indirectDiffuse;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}`,Pf=`
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		vec3 iridescenceFresnelDielectric = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		vec3 iridescenceFresnelMetallic = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.diffuseColor );
		material.iridescenceFresnel = mix( iridescenceFresnelDielectric, iridescenceFresnelMetallic, material.metalness );
		material.iridescenceF0Dielectric = Schlick_to_F0( iridescenceFresnelDielectric, 1.0, dotNVi );
		material.iridescenceF0Metallic = Schlick_to_F0( iridescenceFresnelMetallic, 1.0, dotNVi );
	}
#endif
#ifdef STANDARD
	float dotNVms = saturate( dot( geometryNormal, geometryViewDir ) );
	material.dfg = texture2D( dfgLUT, vec2( material.roughness, dotNVms ) ).rg;
	#if ( NUM_SUN_LIGHTS > 0 || NUM_DIR_LIGHTS > 0 || NUM_POINT_LIGHTS > 0 || NUM_SPOT_LIGHTS > 0 )
		float EssMs = material.dfg.x + material.dfg.y;
		material.multiScatteringCompensation = 1.0 + material.specularColorBlended * ( 1.0 / EssMs - 1.0 );
	#endif
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS ) && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;
	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		spotLight = spotLights[ i ];
		getSpotLightInfo( spotLight, geometryPosition, directLight );
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SUN_LIGHTS > 0 ) && defined( RE_Direct )
	SunLight sunLight;
	#if defined( USE_SHADOWMAP ) && NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHTS; i ++ ) {
		sunLight = sunLights[ i ];
		getSunLightInfo( sunLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SUN_LIGHT_SHADOWS )
		sunLightShadow = sunLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getSunShadow( sunShadowMap[ i ], sunLightShadow, UNROLLED_LOOP_INDEX ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
	RectAreaLight rectAreaLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
	vec3 iblIrradiance = vec3( 0.0 );
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if defined( USE_LIGHT_PROBES )
		irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );
	#endif
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_LIGHT_PROBE_GRIDS > 0
		vec3 probeWorldPos = ( ( vec4( geometryPosition, 1.0 ) - viewMatrix[ 3 ] ) * viewMatrix ).xyz;
		vec3 probeWorldNormal = transformNormalByInverseViewMatrix( geometryNormal, viewMatrix );
		int probeGrid = - 1;
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( isInsideLightProbeGrid( probeWorldPos, probeWorldNormal, probesMin[ i ], probesMax[ i ], probesResolution[ i ] ) ) probeGrid = UNROLLED_LOOP_INDEX;
		}
		#pragma unroll_loop_end
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( probeGrid == UNROLLED_LOOP_INDEX ) irradiance += getLightProbeGridIrradiance( probesSH[ i ], probesMin[ i ], probesMax[ i ], probesResolution[ i ], probeWorldPos, probeWorldNormal );
		}
		#pragma unroll_loop_end
	#endif
#endif
#if defined( RE_IndirectSpecular )
	vec3 radiance = vec3( 0.0 );
	vec3 clearcoatRadiance = vec3( 0.0 );
#endif`,If=`#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_PMREM )
		#if defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG )
			iblIrradiance += getIBLIrradiance( geometryNormal );
		#endif
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		vec3 iblRadiance = getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		vec3 iblRadiance = getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
	#ifdef USE_RETROREFLECTION
		#ifdef USE_ANISOTROPY
			vec3 retroIBLRadiance = getIBLAnisotropyRetroRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
		#else
			vec3 retroIBLRadiance = getIBLRetroRadiance( geometryViewDir, geometryNormal, material.roughness );
		#endif
		iblRadiance = mix( iblRadiance, retroIBLRadiance, saturate( material.retroreflectivity ) );
	#endif
	radiance += iblRadiance;
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,Lf=`#if defined( RE_IndirectDiffuse )
	#if defined( LAMBERT ) || defined( PHONG )
		irradiance += iblIrradiance;
	#endif
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,Df=`#if NUM_LIGHT_PROBE_GRIDS > 0
uniform highp sampler3D probesSH[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMin[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMax[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesResolution[ NUM_LIGHT_PROBE_GRIDS ];
bool isInsideLightProbeGrid( vec3 worldPos, vec3 worldNormal, vec3 probesMin, vec3 probesMax, vec3 probesResolution ) {
	vec3 spacing = ( probesMax - probesMin ) / probesResolution;
	vec3 samplePos = worldPos + worldNormal * spacing * 0.5;
	vec3 margin = spacing * 0.01;
	return all( greaterThanEqual( samplePos, probesMin - margin ) ) && all( lessThanEqual( samplePos, probesMax + margin ) );
}
vec3 getLightProbeGridIrradiance( highp sampler3D probesSH, vec3 probesMin, vec3 probesMax, vec3 probesResolution, vec3 worldPos, vec3 worldNormal ) {
	vec3 res = probesResolution;
	vec3 gridRange = probesMax - probesMin;
	vec3 probeSpacing = gridRange / res;
	vec3 samplePos = worldPos + worldNormal * probeSpacing * 0.5;
	vec3 uvw = clamp( ( samplePos - probesMin ) / gridRange, 0.5 / res, 1.0 - 0.5 / res );
	float nz          = res.z;
	float paddedSlices = nz + 2.0;
	float atlasDepth  = 7.0 * paddedSlices;
	float uvZBase     = uvw.z * nz + 1.0;
	vec4 s0 = texture( probesSH, vec3( uvw.xy, ( uvZBase                       ) / atlasDepth ) );
	vec4 s1 = texture( probesSH, vec3( uvw.xy, ( uvZBase +       paddedSlices   ) / atlasDepth ) );
	vec4 s2 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 2.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s3 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 3.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s4 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 4.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s5 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 5.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s6 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 6.0 * paddedSlices   ) / atlasDepth ) );
	vec3 c0 = s0.xyz;
	vec3 c1 = vec3( s0.w, s1.xy );
	vec3 c2 = vec3( s1.zw, s2.x );
	vec3 c3 = s2.yzw;
	vec3 c4 = s3.xyz;
	vec3 c5 = vec3( s3.w, s4.xy );
	vec3 c6 = vec3( s4.zw, s5.x );
	vec3 c7 = s5.yzw;
	vec3 c8 = s6.xyz;
	float x = worldNormal.x, y = worldNormal.y, z = worldNormal.z;
	vec3 result = c0 * 0.886227;
	result += c1 * 2.0 * 0.511664 * y;
	result += c2 * 2.0 * 0.511664 * z;
	result += c3 * 2.0 * 0.511664 * x;
	result += c4 * 2.0 * 0.429043 * x * y;
	result += c5 * 2.0 * 0.429043 * y * z;
	result += c6 * ( 0.743125 * z * z - 0.247708 );
	result += c7 * 2.0 * 0.429043 * x * z;
	result += c8 * 0.429043 * ( x * x - y * y );
	return max( result, vec3( 0.0 ) );
}
#endif`,Nf=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,Ff=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,Uf=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,Of=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,Bf=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,kf=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,zf=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
	#if defined( USE_POINTS_UV )
		vec2 uv = vUv;
	#else
		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;
	#endif
#endif
#ifdef USE_MAP
	diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif`,Gf=`#if defined( USE_POINTS_UV )
	varying vec2 vUv;
#else
	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
		uniform mat3 uvTransform;
	#endif
#endif
#ifdef USE_MAP
	uniform sampler2D map;
#endif
#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,Hf=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,Vf=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,Wf=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,qf=`#if defined( USE_MORPHCOLORS )
	#if defined( USE_COLOR_ALPHA )
		vColor *= morphTargetBaseInfluence;
	#elif defined( USE_COLOR )
		vColor.rgb *= morphTargetBaseInfluence;
	#endif
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor.rgb += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,Xf=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Yf=`#ifdef USE_MORPHTARGETS
	#ifndef USE_INSTANCING_MORPH
		uniform float morphTargetBaseInfluence;
		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	#endif
	uniform sampler2DArray morphTargetsTexture;
	uniform ivec2 morphTargetsTextureSize;
	vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {
		int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;
		int y = texelIndex / morphTargetsTextureSize.x;
		int x = texelIndex - y * morphTargetsTextureSize.x;
		ivec3 morphUV = ivec3( x, y, morphTargetIndex );
		return texelFetch( morphTargetsTexture, morphUV, 0 );
	}
#endif`,Kf=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Zf=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
#ifdef FLAT_SHADED
	vec3 fdx = dFdx( vViewPosition );
	vec3 fdy = dFdy( vViewPosition );
	vec3 normal = normalize( cross( fdx, fdy ) );
#else
	vec3 normal = normalize( vNormal );
	#ifdef DOUBLE_SIDED
		normal *= faceDirection;
	#endif
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
	#ifdef USE_TANGENT
		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn = getTangentFrame( - vViewPosition, normal,
		#if defined( USE_NORMALMAP )
			vNormalMapUv
		#elif defined( USE_CLEARCOAT_NORMALMAP )
			vClearcoatNormalMapUv
		#else
			vUv
		#endif
		);
	#endif
	#ifdef DOUBLE_SIDED
		tbn[0] *= faceDirection;
		tbn[1] *= faceDirection;
	#endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	#ifdef USE_TANGENT
		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
	#endif
	#ifdef DOUBLE_SIDED
		tbn2[0] *= faceDirection;
		tbn2[1] *= faceDirection;
	#endif
#endif
vec3 nonPerturbedNormal = normal;`,$f=`#ifdef USE_NORMALMAP_OBJECTSPACE
	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#ifdef FLIP_SIDED
		normal = - normal;
	#endif
	#ifdef DOUBLE_SIDED
		normal = normal * faceDirection;
	#endif
	normal = normalize( normalMatrix * normal );
#elif defined( USE_NORMALMAP_TANGENTSPACE )
	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#if defined( USE_PACKED_NORMALMAP )
		mapN = vec3( mapN.xy, sqrt( saturate( 1.0 - dot( mapN.xy, mapN.xy ) ) ) );
	#endif
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`,Jf=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Qf=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,jf=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif`,tp=`#ifdef USE_NORMALMAP
	uniform sampler2D normalMap;
	uniform vec2 normalScale;
#endif
#ifdef USE_NORMALMAP_OBJECTSPACE
	uniform mat3 normalMatrix;
#endif
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )
	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
		vec3 q0 = dFdx( eye_pos.xyz );
		vec3 q1 = dFdy( eye_pos.xyz );
		vec2 st0 = dFdx( uv.st );
		vec2 st1 = dFdy( uv.st );
		vec3 N = surf_norm;
		vec3 q1perp = cross( q1, N );
		vec3 q0perp = cross( N, q0 );
		vec3 T = q1perp * st0.x + q0perp * st1.x;
		vec3 B = q1perp * st0.y + q0perp * st1.y;
		float det = max( dot( T, T ), dot( B, B ) );
		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
		return mat3( T * scale, B * scale, N );
	}
#endif`,ep=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,np=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,ip=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,sp=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,rp=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,ap=`vec3 packNormalToRGB( const in vec3 normal ) {
	return normalize( normal ) * 0.5 + 0.5;
}
vec3 unpackRGBToNormal( const in vec3 rgb ) {
	return 2.0 * rgb.xyz - 1.0;
}
const float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;const float ShiftRight8 = 1. / 256.;
const float Inv255 = 1. / 255.;
const vec4 PackFactors = vec4( 1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0 );
const vec2 UnpackFactors2 = vec2( UnpackDownscale, 1.0 / PackFactors.g );
const vec3 UnpackFactors3 = vec3( UnpackDownscale / PackFactors.rg, 1.0 / PackFactors.b );
const vec4 UnpackFactors4 = vec4( UnpackDownscale / PackFactors.rgb, 1.0 / PackFactors.a );
vec4 packDepthToRGBA( const in float v ) {
	if( v <= 0.0 )
		return vec4( 0., 0., 0., 0. );
	if( v >= 1.0 )
		return vec4( 1., 1., 1., 1. );
	float vuf;
	float af = modf( v * PackFactors.a, vuf );
	float bf = modf( vuf * ShiftRight8, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec4( vuf * Inv255, gf * PackUpscale, bf * PackUpscale, af );
}
vec3 packDepthToRGB( const in float v ) {
	if( v <= 0.0 )
		return vec3( 0., 0., 0. );
	if( v >= 1.0 )
		return vec3( 1., 1., 1. );
	float vuf;
	float bf = modf( v * PackFactors.b, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec3( vuf * Inv255, gf * PackUpscale, bf );
}
vec2 packDepthToRG( const in float v ) {
	if( v <= 0.0 )
		return vec2( 0., 0. );
	if( v >= 1.0 )
		return vec2( 1., 1. );
	float vuf;
	float gf = modf( v * 256., vuf );
	return vec2( vuf * Inv255, gf );
}
float unpackRGBAToDepth( const in vec4 v ) {
	return dot( v, UnpackFactors4 );
}
float unpackRGBToDepth( const in vec3 v ) {
	return dot( v, UnpackFactors3 );
}
float unpackRGToDepth( const in vec2 v ) {
	return v.r * UnpackFactors2.r + v.g * UnpackFactors2.g;
}
vec4 pack2HalfToRGBA( const in vec2 v ) {
	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );
	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );
}
vec2 unpackRGBATo2Half( const in vec4 v ) {
	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );
}
float viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {
	return ( viewZ + near ) / ( near - far );
}
float orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {
	#ifdef USE_REVERSED_DEPTH_BUFFER
	
		return depth * ( far - near ) - far;
	#else
		return depth * ( near - far ) - near;
	#endif
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	
	#ifdef USE_REVERSED_DEPTH_BUFFER
		return ( near * far ) / ( ( near - far ) * depth - near );
	#else
		return ( near * far ) / ( ( far - near ) * depth - far );
	#endif
}`,op=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,lp=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,cp=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,hp=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,up=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,dp=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,fp=`#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		#define SUN_LIGHT_CASCADES 2
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#else
			uniform sampler2D sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#endif
		uniform mat4 sunShadowMatrix[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		uniform vec4 sunShadowCascade[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
		struct SunLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SunLightShadow sunLightShadows[ NUM_SUN_LIGHT_SHADOWS ];
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#else
			uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#endif
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#else
			uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#endif
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform samplerCubeShadow pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#elif defined( SHADOWMAP_TYPE_BASIC )
			uniform samplerCube pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#endif
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float interleavedGradientNoise( vec2 position ) {
			return fract( 52.9829189 * fract( dot( position, vec2( 0.06711056, 0.00583715 ) ) ) );
		}
		vec2 vogelDiskSample( int sampleIndex, int samplesCount, float phi ) {
			const float goldenAngle = 2.399963229728653;
			float r = sqrt( ( float( sampleIndex ) + 0.5 ) / float( samplesCount ) );
			float theta = float( sampleIndex ) * goldenAngle + phi;
			return vec2( cos( theta ), sin( theta ) ) * r;
		}
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float getShadow( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
				vec2 radius = shadowRadius * texelSize;
				float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
				shadow = (
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 0, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 1, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 2, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 3, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 4, 5, phi ) * radius, shadowCoord.z ) )
				) * 0.2;
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#elif defined( SHADOWMAP_TYPE_VSM )
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 distribution = texture2D( shadowMap, shadowCoord.xy ).rg;
				float mean = distribution.x;
				float variance = distribution.y * distribution.y;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					float hard_shadow = step( mean, shadowCoord.z );
				#else
					float hard_shadow = step( shadowCoord.z, mean );
				#endif
				
				if ( hard_shadow == 1.0 ) {
					shadow = 1.0;
				} else {
					variance = max( variance, 0.0000001 );
					float d = shadowCoord.z - mean;
					float p_max = variance / ( variance + d * d );
					p_max = clamp( ( p_max - 0.3 ) / 0.65, 0.0, 1.0 );
					shadow = max( hard_shadow, p_max );
				}
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#else
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				float depth = texture2D( shadowMap, shadowCoord.xy ).r;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					shadow = step( depth, shadowCoord.z );
				#else
					shadow = step( shadowCoord.z, depth );
				#endif
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#endif
	#if NUM_SUN_LIGHT_SHADOWS > 0
		float getSunShadow(
			#if defined( SHADOWMAP_TYPE_PCF )
				sampler2DShadow shadowMap,
			#else
				sampler2D shadowMap,
			#endif
			SunLightShadow sunLightShadow,
			int shadowIndex
		) {
			vec4 shadowWorldPosition = vec4( vSunShadowWorldPosition.xyz + vSunShadowWorldNormal * sunLightShadow.shadowNormalBias, 1.0 );
			float viewDepth = vSunShadowWorldPosition.w;
			int cascadeOffset = shadowIndex * SUN_LIGHT_CASCADES;
			float shadow = 1.0;
			for ( int i = SUN_LIGHT_CASCADES - 1; i >= 0; i -- ) {
				vec4 cascade = sunShadowCascade[ cascadeOffset + i ];
				if ( viewDepth >= cascade.x && viewDepth < cascade.y ) {
					float cascadeShadow = getShadow(
						shadowMap,
						sunLightShadow.shadowMapSize,
						sunLightShadow.shadowIntensity,
						sunLightShadow.shadowBias,
						sunLightShadow.shadowRadius,
						sunShadowMatrix[ cascadeOffset + i ] * shadowWorldPosition
					);
					shadow = mix( cascadeShadow, shadow, smoothstep( cascade.z, cascade.y, viewDepth ) );
				}
			}
			return shadow;
		}
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	#if defined( SHADOWMAP_TYPE_PCF )
	float getPointShadow( samplerCubeShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 bd3D = normalize( lightToPosition );
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float lightDistance = length( lightToPosition );
			float depthRange = shadowCameraFar - shadowCameraNear;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				float depthA = - shadowCameraNear / depthRange - shadowBias;
				float depthB = shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#else
				float depthA = shadowCameraFar / depthRange + shadowBias;
				float depthB = - shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#endif
			float texelSize = shadowRadius / shadowMapSize.x;
			vec3 absDir = abs( bd3D );
			vec3 tangent = absDir.x > absDir.z ? vec3( 0.0, 1.0, 0.0 ) : vec3( 1.0, 0.0, 0.0 );
			tangent = normalize( cross( bd3D, tangent ) );
			vec3 bitangent = cross( bd3D, tangent );
			float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
			shadow = 0.0;
			for ( int i = 0; i < 5; i ++ ) {
				vec2 offset = vogelDiskSample( i, 5, phi );
				vec3 direction = bd3D + ( tangent * offset.x + bitangent * offset.y ) * texelSize;
				vec3 absDirection = abs( direction );
				float dp = depthA + depthB / max( max( absDirection.x, absDirection.y ), absDirection.z );
				shadow += texture( shadowMap, vec4( direction, dp ) );
			}
			shadow *= 0.2;
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#elif defined( SHADOWMAP_TYPE_BASIC )
	float getPointShadow( samplerCube shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float dp = ( shadowCameraFar * ( viewSpaceZ - shadowCameraNear ) ) / ( viewSpaceZ * ( shadowCameraFar - shadowCameraNear ) );
			dp += shadowBias;
			vec3 bd3D = normalize( lightToPosition );
			float depth = textureCube( shadowMap, bd3D ).r;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				depth = 1.0 - depth;
			#endif
			shadow = step( dp, depth );
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#endif
	#endif
#endif`,pp=`#if NUM_SPOT_LIGHT_COORDS > 0
	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
#endif`,mp=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_SUN_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	#ifdef HAS_NORMAL
		vec3 shadowWorldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
	#else
		vec3 shadowWorldNormal = vec3( 0.0 );
	#endif
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
	#if NUM_SUN_LIGHT_SHADOWS > 0
		vSunShadowWorldPosition = vec4( worldPosition.xyz, - mvPosition.z );
		vSunShadowWorldNormal = shadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );
			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
		shadowWorldPosition = worldPosition;
		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;
		#endif
		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;
	}
	#pragma unroll_loop_end
#endif`,gp=`float getShadowMask() {
	float shadow = 1.0;
	#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHT_SHADOWS; i ++ ) {
		sunLight = sunLightShadows[ i ];
		shadow *= receiveShadow ? getSunShadow( sunShadowMap[ i ], sunLight, UNROLLED_LOOP_INDEX ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		directionalLight = directionalLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowIntensity, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {
		spotLight = spotLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowIntensity, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0 && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
	PointLightShadow pointLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		pointLight = pointLightShadows[ i ];
		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowIntensity, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#endif
	return shadow;
}`,xp=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,_p=`#ifdef USE_SKINNING
	uniform mat4 bindMatrix;
	uniform mat4 bindMatrixInverse;
	uniform highp sampler2D boneTexture;
	mat4 getBoneMatrix( const in float i ) {
		int size = textureSize( boneTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif`,yp=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,vp=`#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif`,Mp=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,Sp=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,bp=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,wp=`#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
	return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 CineonToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	color = max( vec3( 0.0 ), color - 0.004 );
	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
	return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
	const mat3 ACESInputMat = mat3(
		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),
		vec3( 0.04823, 0.01566, 0.83777 )
	);
	const mat3 ACESOutputMat = mat3(
		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),
		vec3( -0.07367, -0.00605,  1.07602 )
	);
	color *= toneMappingExposure / 0.6;
	color = ACESInputMat * color;
	color = RRTAndODTFit( color );
	color = ACESOutputMat * color;
	return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
	vec3( 1.6605, - 0.1246, - 0.0182 ),
	vec3( - 0.5876, 1.1329, - 0.1006 ),
	vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
	vec3( 0.6274, 0.0691, 0.0164 ),
	vec3( 0.3293, 0.9195, 0.0880 ),
	vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
	vec3 x2 = x * x;
	vec3 x4 = x2 * x2;
	return + 15.5 * x4 * x2
		- 40.14 * x4 * x
		+ 31.96 * x4
		- 6.868 * x2 * x
		+ 0.4298 * x2
		+ 0.1191 * x
		- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
	const mat3 AgXInsetMatrix = mat3(
		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
	);
	const mat3 AgXOutsetMatrix = mat3(
		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
	);
	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;
	color *= toneMappingExposure;
	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
	color = AgXInsetMatrix * color;
	color = max( color, 1e-10 );	color = log2( color );
	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
	color = clamp( color, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = AgXOutsetMatrix * color;
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
	color = clamp( color, 0.0, 1.0 );
	return color;
}
vec3 NeutralToneMapping( vec3 color ) {
	const float StartCompression = 0.8 - 0.04;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= offset;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}
vec3 CustomToneMapping( vec3 color ) { return color; }`,Tp=`#ifdef USE_TRANSMISSION
	material.transmission = transmission;
	material.transmissionAlpha = 1.0;
	material.thickness = thickness;
	material.attenuationDistance = attenuationDistance;
	material.attenuationColor = attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
	#endif
	#ifdef USE_THICKNESSMAP
		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
	#endif
	vec3 pos = vWorldPosition;
	vec3 v = normalize( cameraPosition - pos );
	vec3 n = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseContribution, material.specularColorBlended, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`,Ep=`#ifdef USE_TRANSMISSION
	uniform float transmission;
	uniform float thickness;
	uniform float attenuationDistance;
	uniform vec3 attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		uniform sampler2D transmissionMap;
	#endif
	#ifdef USE_THICKNESSMAP
		uniform sampler2D thicknessMap;
	#endif
	uniform vec2 transmissionSamplerSize;
	uniform sampler2D transmissionSamplerMap;
	uniform mat4 modelMatrix;
	uniform mat4 projectionMatrix;
	varying vec3 vWorldPosition;
	float w0( float a ) {
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );
	}
	float w1( float a ) {
		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );
	}
	float w2( float a ){
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );
	}
	float w3( float a ) {
		return ( 1.0 / 6.0 ) * ( a * a * a );
	}
	float g0( float a ) {
		return w0( a ) + w1( a );
	}
	float g1( float a ) {
		return w2( a ) + w3( a );
	}
	float h0( float a ) {
		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );
	}
	float h1( float a ) {
		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );
	}
	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {
		uv = uv * texelSize.zw + 0.5;
		vec2 iuv = floor( uv );
		vec2 fuv = fract( uv );
		float g0x = g0( fuv.x );
		float g1x = g1( fuv.x );
		float h0x = h0( fuv.x );
		float h1x = h1( fuv.x );
		float h0y = h0( fuv.y );
		float h1y = h1( fuv.y );
		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +
			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );
	}
	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {
		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );
		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );
		vec2 fLodSizeInv = 1.0 / fLodSize;
		vec2 cLodSizeInv = 1.0 / cLodSize;
		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );
		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );
		return mix( fSample, cSample, fract( lod ) );
	}
	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
		vec3 modelScale;
		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
		return normalize( refractionVector ) * thickness * modelScale;
	}
	float applyIorToRoughness( const in float roughness, const in float ior ) {
		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
	}
	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );
		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
	}
	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
		if ( isinf( attenuationDistance ) ) {
			return vec3( 1.0 );
		} else {
			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;
		}
	}
	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
		const in mat4 viewMatrix, const in mat4 projMatrix, const in float dispersion, const in float ior, const in float thickness,
		const in vec3 attenuationColor, const in float attenuationDistance ) {
		vec4 transmittedLight;
		vec3 transmittance;
		#ifdef USE_DISPERSION
			float halfSpread = ( ior - 1.0 ) * 0.025 * dispersion;
			vec3 iors = vec3( ior - halfSpread, ior, ior + halfSpread );
			for ( int i = 0; i < 3; i ++ ) {
				vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, iors[ i ], modelMatrix );
				vec3 refractedRayExit = position + transmissionRay;
				vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
				vec2 refractionCoords = ndcPos.xy / ndcPos.w;
				refractionCoords += 1.0;
				refractionCoords /= 2.0;
				vec4 transmissionSample = getTransmissionSample( refractionCoords, roughness, iors[ i ] );
				transmittedLight[ i ] = transmissionSample[ i ];
				transmittedLight.a += transmissionSample.a;
				transmittance[ i ] = diffuseColor[ i ] * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance )[ i ];
			}
			transmittedLight.a /= 3.0;
		#else
			vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
			vec3 refractedRayExit = position + transmissionRay;
			vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
			vec2 refractionCoords = ndcPos.xy / ndcPos.w;
			refractionCoords += 1.0;
			refractionCoords /= 2.0;
			transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
			transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );
		#endif
		vec3 attenuatedColor = transmittance * transmittedLight.rgb;
		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;
		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );
	}
#endif`,Ap=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_SPECULARMAP
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,Rp=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_DISPLACEMENTMAP
	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	uniform mat3 diffuseRoughnessMapTransform;
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SPECULARMAP
	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,Cp=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	vUv = vec3( uv, 1 ).xy;
#endif
#ifdef USE_MAP
	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ALPHAMAP
	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_LIGHTMAP
	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_AOMAP
	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_BUMPMAP
	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_NORMALMAP
	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DISPLACEMENTMAP
	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_EMISSIVEMAP
	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_METALNESSMAP
	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ROUGHNESSMAP
	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	vDiffuseRoughnessMapUv = ( diffuseRoughnessMapTransform * vec3( DIFFUSE_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ANISOTROPYMAP
	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOATMAP
	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCEMAP
	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_COLORMAP
	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULARMAP
	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_COLORMAP
	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_TRANSMISSIONMAP
	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_THICKNESSMAP
	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;
#endif`,Pp=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,Ip=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,Lp=`uniform sampler2D t2D;
uniform float backgroundIntensity;
varying vec2 vUv;
void main() {
	vec4 texColor = texture2D( t2D, vUv );
	#ifdef DECODE_VIDEO_TEXTURE
		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Dp=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Np=`uniform float backgroundBlurriness;
uniform float backgroundIntensity;
uniform mat3 backgroundRotation;
varying vec3 vWorldDirection;
#include <envmap_common_pars_fragment>
void main() {
	#ifdef ENVMAP_TYPE_PMREM
		vec4 texColor = textureLod( envMap, backgroundRotation * vWorldDirection, roughnessToMip( backgroundBlurriness ) );
	#else
		vec4 texColor = textureCube( envMap, backgroundRotation * vWorldDirection );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Fp=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Up=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Op=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec2 vHighPrecisionZW;
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vHighPrecisionZW = gl_Position.zw;
}`,Bp=`#if DEPTH_PACKING == 3200
	uniform float opacity;
#endif
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec2 vHighPrecisionZW;
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#if DEPTH_PACKING == 3200
		diffuseColor.a = opacity;
	#endif
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <logdepthbuf_fragment>
	#ifdef USE_REVERSED_DEPTH_BUFFER
		float fragCoordZ = vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ];
	#else
		float fragCoordZ = 0.5 * vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ] + 0.5;
	#endif
	#if DEPTH_PACKING == 3200
		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
	#elif DEPTH_PACKING == 3201
		gl_FragColor = packDepthToRGBA( fragCoordZ );
	#elif DEPTH_PACKING == 3202
		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );
	#elif DEPTH_PACKING == 3203
		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );
	#endif
}`,kp=`#define DISTANCE
varying vec3 vWorldPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <clipping_planes_vertex>
	vWorldPosition = worldPosition.xyz;
}`,zp=`#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist );
	gl_FragColor = vec4( dist, 0.0, 0.0, 1.0 );
}`,Gp=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,Hp=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Vp=`uniform float scale;
attribute float lineDistance;
varying float vLineDistance;
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	vLineDistance = scale * lineDistance;
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,Wp=`uniform vec3 diffuse;
uniform float opacity;
uniform float dashSize;
uniform float totalSize;
varying float vLineDistance;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	if ( mod( vLineDistance, totalSize ) > dashSize ) {
		discard;
	}
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,qp=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinbase_vertex>
		#include <skinnormal_vertex>
		#include <defaultnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <fog_vertex>
}`,Xp=`uniform vec3 diffuse;
uniform float opacity;
#ifndef FLAT_SHADED
	varying vec3 vNormal;
#endif
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;
	#else
		reflectedLight.indirectDiffuse += vec3( 1.0 );
	#endif
	#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= diffuseColor.rgb;
	vec3 outgoingLight = reflectedLight.indirectDiffuse;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Yp=`#define LAMBERT
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,Kp=`#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_lambert_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Zp=`#define MATCAP
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
	vViewPosition = - mvPosition.xyz;
}`,$p=`#define MATCAP
uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	vec3 viewDir = normalize( vViewPosition );
	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
	vec3 y = cross( viewDir, x );
	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;
	#ifdef USE_MATCAP
		vec4 matcapColor = texture2D( matcap, uv );
	#else
		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );
	#endif
	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Jp=`#define NORMAL
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	vViewPosition = - mvPosition.xyz;
#endif
}`,Qp=`#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	gl_FragColor = vec4( normalize( normal ) * 0.5 + 0.5, diffuseColor.a );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}`,jp=`#define PHONG
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,tm=`#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_phong_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,em=`#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
	vWorldPosition = worldPosition.xyz;
#endif
}`,nm=`#define STANDARD
#ifdef PHYSICAL
	#define IOR
	#define USE_SPECULAR
#endif
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;
#ifdef IOR
	uniform float ior;
#endif
#ifdef USE_SPECULAR
	uniform float specularIntensity;
	uniform vec3 specularColor;
	#ifdef USE_SPECULAR_COLORMAP
		uniform sampler2D specularColorMap;
	#endif
	#ifdef USE_SPECULAR_INTENSITYMAP
		uniform sampler2D specularIntensityMap;
	#endif
#endif
#ifdef USE_CLEARCOAT
	uniform float clearcoat;
	uniform float clearcoatRoughness;
#endif
#ifdef USE_DIFFUSE_ROUGHNESS
	uniform float diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		uniform sampler2D diffuseRoughnessMap;
	#endif
#endif
#ifdef USE_DISPERSION
	uniform float dispersion;
#endif
#ifdef USE_RETROREFLECTION
	uniform float retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	uniform float iridescence;
	uniform float iridescenceIOR;
	uniform float iridescenceThicknessMinimum;
	uniform float iridescenceThicknessMaximum;
#endif
#ifdef USE_SHEEN
	uniform vec3 sheenColor;
	uniform float sheenRoughness;
	#ifdef USE_SHEEN_COLORMAP
		uniform sampler2D sheenColorMap;
	#endif
	#ifdef USE_SHEEN_ROUGHNESSMAP
		uniform sampler2D sheenRoughnessMap;
	#endif
#endif
#ifdef USE_ANISOTROPY
	uniform vec2 anisotropyVector;
	#ifdef USE_ANISOTROPYMAP
		uniform sampler2D anisotropyMap;
	#endif
#endif
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <roughnessmap_fragment>
	#include <metalnessmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <clearcoat_normal_fragment_begin>
	#include <clearcoat_normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_physical_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
	#include <transmission_fragment>
	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
	#ifdef USE_SHEEN
 
		outgoingLight = outgoingLight + sheenSpecularDirect + sheenSpecularIndirect;
 
 	#endif
	#ifdef USE_CLEARCOAT
		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );
		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );
		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
	#endif
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,im=`#define TOON
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,sm=`#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_toon_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,rm=`uniform float size;
uniform float scale;
#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#ifdef USE_POINTS_UV
	varying vec2 vUv;
	uniform mat3 uvTransform;
#endif
void main() {
	#ifdef USE_POINTS_UV
		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	#endif
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	gl_PointSize = size;
	#ifdef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );
	#endif
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <fog_vertex>
}`,am=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_particle_fragment>
	#include <color_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,om=`#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,lm=`uniform vec3 color;
uniform float opacity;
#include <common>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
	#include <logdepthbuf_fragment>
	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,cm=`uniform float rotation;
uniform vec2 center;
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	vec4 mvPosition = modelViewMatrix[ 3 ];
	vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );
	#ifndef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) scale *= - mvPosition.z;
	#endif
	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
	vec2 rotatedPosition;
	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
	mvPosition.xy += rotatedPosition;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,hm=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,Wt={alphahash_fragment:Id,alphahash_pars_fragment:Ld,alphamap_fragment:Dd,alphamap_pars_fragment:Nd,alphatest_fragment:Fd,alphatest_pars_fragment:Ud,aomap_fragment:Od,aomap_pars_fragment:Bd,batching_pars_vertex:kd,batching_vertex:zd,begin_vertex:Gd,beginnormal_vertex:Hd,bsdfs:Vd,iridescence_fragment:Wd,bumpmap_pars_fragment:qd,clipping_planes_fragment:Xd,clipping_planes_pars_fragment:Yd,clipping_planes_pars_vertex:Kd,clipping_planes_vertex:Zd,color_fragment:$d,color_pars_fragment:Jd,color_pars_vertex:Qd,color_vertex:jd,common:tf,defaultnormal_vertex:ef,displacementmap_pars_vertex:nf,displacementmap_vertex:sf,emissivemap_fragment:rf,emissivemap_pars_fragment:af,colorspace_fragment:of,colorspace_pars_fragment:lf,envmap_fragment:cf,envmap_common_pars_fragment:hf,envmap_pars_fragment:uf,envmap_pars_vertex:df,envmap_physical_pars_fragment:bf,envmap_vertex:ff,fog_vertex:pf,fog_pars_vertex:mf,fog_fragment:gf,fog_pars_fragment:xf,gradientmap_pars_fragment:_f,lightmap_pars_fragment:yf,lights_lambert_fragment:vf,lights_lambert_pars_fragment:Mf,lights_pars_begin:Sf,lights_toon_fragment:wf,lights_toon_pars_fragment:Tf,lights_phong_fragment:Ef,lights_phong_pars_fragment:Af,lights_physical_fragment:Rf,lights_physical_pars_fragment:Cf,lights_fragment_begin:Pf,lights_fragment_maps:If,lights_fragment_end:Lf,lightprobes_pars_fragment:Df,logdepthbuf_fragment:Nf,logdepthbuf_pars_fragment:Ff,logdepthbuf_pars_vertex:Uf,logdepthbuf_vertex:Of,map_fragment:Bf,map_pars_fragment:kf,map_particle_fragment:zf,map_particle_pars_fragment:Gf,metalnessmap_fragment:Hf,metalnessmap_pars_fragment:Vf,morphinstance_vertex:Wf,morphcolor_vertex:qf,morphnormal_vertex:Xf,morphtarget_pars_vertex:Yf,morphtarget_vertex:Kf,normal_fragment_begin:Zf,normal_fragment_maps:$f,normal_pars_fragment:Jf,normal_pars_vertex:Qf,normal_vertex:jf,normalmap_pars_fragment:tp,clearcoat_normal_fragment_begin:ep,clearcoat_normal_fragment_maps:np,clearcoat_pars_fragment:ip,iridescence_pars_fragment:sp,opaque_fragment:rp,packing:ap,premultiplied_alpha_fragment:op,project_vertex:lp,dithering_fragment:cp,dithering_pars_fragment:hp,roughnessmap_fragment:up,roughnessmap_pars_fragment:dp,shadowmap_pars_fragment:fp,shadowmap_pars_vertex:pp,shadowmap_vertex:mp,shadowmask_pars_fragment:gp,skinbase_vertex:xp,skinning_pars_vertex:_p,skinning_vertex:yp,skinnormal_vertex:vp,specularmap_fragment:Mp,specularmap_pars_fragment:Sp,tonemapping_fragment:bp,tonemapping_pars_fragment:wp,transmission_fragment:Tp,transmission_pars_fragment:Ep,uv_pars_fragment:Ap,uv_pars_vertex:Rp,uv_vertex:Cp,worldpos_vertex:Pp,background_vert:Ip,background_frag:Lp,backgroundCube_vert:Dp,backgroundCube_frag:Np,cube_vert:Fp,cube_frag:Up,depth_vert:Op,depth_frag:Bp,distance_vert:kp,distance_frag:zp,equirect_vert:Gp,equirect_frag:Hp,linedashed_vert:Vp,linedashed_frag:Wp,meshbasic_vert:qp,meshbasic_frag:Xp,meshlambert_vert:Yp,meshlambert_frag:Kp,meshmatcap_vert:Zp,meshmatcap_frag:$p,meshnormal_vert:Jp,meshnormal_frag:Qp,meshphong_vert:jp,meshphong_frag:tm,meshphysical_vert:em,meshphysical_frag:nm,meshtoon_vert:im,meshtoon_frag:sm,points_vert:rm,points_frag:am,shadow_vert:om,shadow_frag:lm,sprite_vert:cm,sprite_frag:hm},xt={common:{diffuse:{value:new vt(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new Bt},alphaMap:{value:null},alphaMapTransform:{value:new Bt},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new Bt}},envmap:{envMap:{value:null},envMapRotation:{value:new Bt},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new Bt}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new Bt}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new Bt},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new Bt},normalScale:{value:new Vt(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new Bt},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new Bt}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new Bt}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new Bt}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new vt(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]}},points:{diffuse:{value:new vt(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new Bt},alphaTest:{value:0},uvTransform:{value:new Bt}},sprite:{diffuse:{value:new vt(16777215)},opacity:{value:1},center:{value:new Vt(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new Bt},alphaMap:{value:null},alphaMapTransform:{value:new Bt},alphaTest:{value:0}}},Nn={basic:{uniforms:Ke([xt.common,xt.specularmap,xt.envmap,xt.aomap,xt.lightmap,xt.fog]),vertexShader:Wt.meshbasic_vert,fragmentShader:Wt.meshbasic_frag},lambert:{uniforms:Ke([xt.common,xt.specularmap,xt.envmap,xt.aomap,xt.lightmap,xt.emissivemap,xt.bumpmap,xt.normalmap,xt.displacementmap,xt.fog,xt.lights,{emissive:{value:new vt(0)},envMapIntensity:{value:1}}]),vertexShader:Wt.meshlambert_vert,fragmentShader:Wt.meshlambert_frag},phong:{uniforms:Ke([xt.common,xt.specularmap,xt.envmap,xt.aomap,xt.lightmap,xt.emissivemap,xt.bumpmap,xt.normalmap,xt.displacementmap,xt.fog,xt.lights,{emissive:{value:new vt(0)},specular:{value:new vt(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:Wt.meshphong_vert,fragmentShader:Wt.meshphong_frag},standard:{uniforms:Ke([xt.common,xt.envmap,xt.aomap,xt.lightmap,xt.emissivemap,xt.bumpmap,xt.normalmap,xt.displacementmap,xt.roughnessmap,xt.metalnessmap,xt.fog,xt.lights,{emissive:{value:new vt(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:Wt.meshphysical_vert,fragmentShader:Wt.meshphysical_frag},toon:{uniforms:Ke([xt.common,xt.aomap,xt.lightmap,xt.emissivemap,xt.bumpmap,xt.normalmap,xt.displacementmap,xt.gradientmap,xt.fog,xt.lights,{emissive:{value:new vt(0)}}]),vertexShader:Wt.meshtoon_vert,fragmentShader:Wt.meshtoon_frag},matcap:{uniforms:Ke([xt.common,xt.bumpmap,xt.normalmap,xt.displacementmap,xt.fog,{matcap:{value:null}}]),vertexShader:Wt.meshmatcap_vert,fragmentShader:Wt.meshmatcap_frag},points:{uniforms:Ke([xt.points,xt.fog]),vertexShader:Wt.points_vert,fragmentShader:Wt.points_frag},dashed:{uniforms:Ke([xt.common,xt.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:Wt.linedashed_vert,fragmentShader:Wt.linedashed_frag},depth:{uniforms:Ke([xt.common,xt.displacementmap]),vertexShader:Wt.depth_vert,fragmentShader:Wt.depth_frag},normal:{uniforms:Ke([xt.common,xt.bumpmap,xt.normalmap,xt.displacementmap,{opacity:{value:1}}]),vertexShader:Wt.meshnormal_vert,fragmentShader:Wt.meshnormal_frag},sprite:{uniforms:Ke([xt.sprite,xt.fog]),vertexShader:Wt.sprite_vert,fragmentShader:Wt.sprite_frag},background:{uniforms:{uvTransform:{value:new Bt},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:Wt.background_vert,fragmentShader:Wt.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new Bt}},vertexShader:Wt.backgroundCube_vert,fragmentShader:Wt.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:Wt.cube_vert,fragmentShader:Wt.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:Wt.equirect_vert,fragmentShader:Wt.equirect_frag},distance:{uniforms:Ke([xt.common,xt.displacementmap,{referencePosition:{value:new U},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:Wt.distance_vert,fragmentShader:Wt.distance_frag},shadow:{uniforms:Ke([xt.lights,xt.fog,{color:{value:new vt(0)},opacity:{value:1}}]),vertexShader:Wt.shadow_vert,fragmentShader:Wt.shadow_frag}};Nn.physical={uniforms:Ke([Nn.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new Bt},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new Bt},clearcoatNormalScale:{value:new Vt(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new Bt},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new Bt},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new Bt},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new Bt},sheen:{value:0},sheenColor:{value:new vt(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new Bt},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new Bt},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new Bt},transmissionSamplerSize:{value:new Vt},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new Bt},attenuationDistance:{value:0},attenuationColor:{value:new vt(0)},specularColor:{value:new vt(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new Bt},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new Bt},anisotropyVector:{value:new Vt},anisotropyMap:{value:null},anisotropyMapTransform:{value:new Bt}}]),vertexShader:Wt.meshphysical_vert,fragmentShader:Wt.meshphysical_frag};var ao={r:0,b:0,g:0},um=new ne,nu=new Bt;nu.set(-1,0,0,0,1,0,0,0,1);function dm(s,t,e,n,i,r){let a=new vt(0),o=i===!0?0:1,l,c,u=null,f=0,d=null;function h(x){let M=x.isScene===!0?x.background:null;if(M&&M.isTexture){let v=x.backgroundBlurriness>0;M=t.get(M,v)}return M}function g(x){let M=!1,v=h(x);v===null?p(a,o):v&&v.isColor&&(p(v,1),M=!0);let T=s.xr.getEnvironmentBlendMode();T==="additive"?e.buffers.color.setClear(0,0,0,1,r):T==="alpha-blend"&&e.buffers.color.setClear(0,0,0,0,r),(s.autoClear||M)&&(e.buffers.depth.setTest(!0),e.buffers.depth.setMask(!0),e.buffers.color.setMask(!0),s.clear(s.autoClearColor,s.autoClearDepth,s.autoClearStencil))}function y(x,M){let v=h(M);v&&v.isCubeTexture?(c===void 0&&(c=new Ft(new Me(1,1,1),new pn({name:"BackgroundCubeMaterial",uniforms:Di(Nn.backgroundCube.uniforms),vertexShader:Nn.backgroundCube.vertexShader,fragmentShader:Nn.backgroundCube.fragmentShader,side:He,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),c.geometry.deleteAttribute("normal"),c.geometry.deleteAttribute("uv"),c.onBeforeRender=function(T,w,_){this.matrixWorld.copyPosition(_.matrixWorld)},Object.defineProperty(c.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),n.update(c)),c.material.uniforms.envMap.value=v,c.material.uniforms.backgroundBlurriness.value=M.backgroundBlurriness,c.material.uniforms.backgroundIntensity.value=M.backgroundIntensity,c.material.uniforms.backgroundRotation.value.setFromMatrix4(um.makeRotationFromEuler(M.backgroundRotation)).transpose(),v.isRenderTargetTexture===!1&&c.material.uniforms.backgroundRotation.value.premultiply(nu),c.material.toneMapped=Kt.getTransfer(v.colorSpace)!==ae,(u!==v||f!==v.version||d!==s.toneMapping)&&(c.material.needsUpdate=!0,u=v,f=v.version,d=s.toneMapping),c.layers.enableAll(),x.unshift(c,c.geometry,c.material,0,0,null)):v&&v.isTexture&&(l===void 0&&(l=new Ft(new Vs(2,2),new pn({name:"BackgroundMaterial",uniforms:Di(Nn.background.uniforms),vertexShader:Nn.background.vertexShader,fragmentShader:Nn.background.fragmentShader,side:ci,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),l.geometry.deleteAttribute("normal"),Object.defineProperty(l.material,"map",{get:function(){return this.uniforms.t2D.value}}),n.update(l)),l.material.uniforms.t2D.value=v,l.material.uniforms.backgroundIntensity.value=M.backgroundIntensity,l.material.toneMapped=Kt.getTransfer(v.colorSpace)!==ae,v.matrixAutoUpdate===!0&&v.updateMatrix(),l.material.uniforms.uvTransform.value.copy(v.matrix),(u!==v||f!==v.version||d!==s.toneMapping)&&(l.material.needsUpdate=!0,u=v,f=v.version,d=s.toneMapping),l.layers.enableAll(),x.unshift(l,l.geometry,l.material,0,0,null))}function p(x,M){x.getRGB(ao,Fl(s)),e.buffers.color.setClear(ao.r,ao.g,ao.b,M,r)}function m(){c!==void 0&&(c.geometry.dispose(),c.material.dispose(),c=void 0),l!==void 0&&(l.geometry.dispose(),l.material.dispose(),l=void 0)}return{getClearColor:function(){return a},setClearColor:function(x,M=1){a.set(x),o=M,p(a,o)},getClearAlpha:function(){return o},setClearAlpha:function(x){o=x,p(a,o)},render:g,addToRenderList:y,dispose:m}}function fm(s,t){let e=s.getParameter(s.MAX_VERTEX_ATTRIBS),n={},i=d(null),r=i,a=!1;function o(I,D,B,P,k){let q=!1,O=f(I,P,B,D);r!==O&&(r=O,c(r.object)),q=h(I,P,B,k),q&&g(I,P,B,k),k!==null&&t.update(k,s.ELEMENT_ARRAY_BUFFER),(q||a)&&(a=!1,v(I,D,B,P),k!==null&&s.bindBuffer(s.ELEMENT_ARRAY_BUFFER,t.get(k).buffer))}function l(){return s.createVertexArray()}function c(I){return s.bindVertexArray(I)}function u(I){return s.deleteVertexArray(I)}function f(I,D,B,P){let k=P.wireframe===!0,q=n[D.id];q===void 0&&(q={},n[D.id]=q);let O=I.isInstancedMesh===!0?I.id:0,j=q[O];j===void 0&&(j={},q[O]=j);let H=j[B.id];H===void 0&&(H={},j[B.id]=H);let $=H[k];return $===void 0&&($=d(l()),H[k]=$),$}function d(I){let D=[],B=[],P=[];for(let k=0;k<e;k++)D[k]=0,B[k]=0,P[k]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:D,enabledAttributes:B,attributeDivisors:P,object:I,attributes:{},index:null}}function h(I,D,B,P){let k=r.attributes,q=D.attributes,O=0,j=B.getAttributes();for(let H in j)if(j[H].location>=0){let tt=k[H],mt=q[H];if(mt===void 0&&(H==="instanceMatrix"&&I.instanceMatrix&&(mt=I.instanceMatrix),H==="instanceColor"&&I.instanceColor&&(mt=I.instanceColor)),tt===void 0||tt.attribute!==mt||mt&&tt.data!==mt.data)return!0;O++}return r.attributesNum!==O||r.index!==P}function g(I,D,B,P){let k={},q=D.attributes,O=0,j=B.getAttributes();for(let H in j)if(j[H].location>=0){let tt=q[H];tt===void 0&&(H==="instanceMatrix"&&I.instanceMatrix&&(tt=I.instanceMatrix),H==="instanceColor"&&I.instanceColor&&(tt=I.instanceColor));let mt={};mt.attribute=tt,tt&&tt.data&&(mt.data=tt.data),k[H]=mt,O++}r.attributes=k,r.attributesNum=O,r.index=P}function y(){let I=r.newAttributes;for(let D=0,B=I.length;D<B;D++)I[D]=0}function p(I){m(I,0)}function m(I,D){let B=r.newAttributes,P=r.enabledAttributes,k=r.attributeDivisors;B[I]=1,P[I]===0&&(s.enableVertexAttribArray(I),P[I]=1),k[I]!==D&&(s.vertexAttribDivisor(I,D),k[I]=D)}function x(){let I=r.newAttributes,D=r.enabledAttributes;for(let B=0,P=D.length;B<P;B++)D[B]!==I[B]&&(s.disableVertexAttribArray(B),D[B]=0)}function M(I,D,B,P,k,q,O){O===!0?s.vertexAttribIPointer(I,D,B,k,q):s.vertexAttribPointer(I,D,B,P,k,q)}function v(I,D,B,P){y();let k=P.attributes,q=B.getAttributes(),O=D.defaultAttributeValues;for(let j in q){let H=q[j];if(H.location>=0){let $=k[j];if($===void 0&&(j==="instanceMatrix"&&I.instanceMatrix&&($=I.instanceMatrix),j==="instanceColor"&&I.instanceColor&&($=I.instanceColor)),$!==void 0){let tt=$.normalized,mt=$.itemSize,wt=t.get($);if(wt===void 0)continue;let Q=wt.buffer,ct=wt.type,yt=wt.bytesPerElement,At=ct===s.INT||ct===s.UNSIGNED_INT||$.gpuType===va;if($.isInterleavedBufferAttribute){let lt=$.data,Rt=lt.isInterleavedBuffer===!0?lt.stride:lt.itemSize,te=$.offset;if(lt.isInstancedInterleavedBuffer||lt.isInstancedBufferAttribute){for(let Ct=0;Ct<H.locationSize;Ct++)m(H.location+Ct,lt.meshPerAttribute);I.isInstancedMesh!==!0&&P._maxInstanceCount===void 0&&(P._maxInstanceCount=lt.meshPerAttribute*lt.count)}else for(let Ct=0;Ct<H.locationSize;Ct++)p(H.location+Ct);s.bindBuffer(s.ARRAY_BUFFER,Q);for(let Ct=0;Ct<H.locationSize;Ct++)M(H.location+Ct,mt/H.locationSize,ct,tt,Rt*yt,(te+mt/H.locationSize*Ct)*yt,At)}else{if($.isInstancedBufferAttribute){for(let lt=0;lt<H.locationSize;lt++)m(H.location+lt,$.meshPerAttribute);I.isInstancedMesh!==!0&&P._maxInstanceCount===void 0&&(P._maxInstanceCount=$.meshPerAttribute*$.count)}else for(let lt=0;lt<H.locationSize;lt++)p(H.location+lt);s.bindBuffer(s.ARRAY_BUFFER,Q);for(let lt=0;lt<H.locationSize;lt++)M(H.location+lt,mt/H.locationSize,ct,tt,mt*yt,mt/H.locationSize*lt*yt,At)}}else if(O!==void 0){let tt=O[j];if(tt!==void 0)switch(tt.length){case 2:s.vertexAttrib2fv(H.location,tt);break;case 3:s.vertexAttrib3fv(H.location,tt);break;case 4:s.vertexAttrib4fv(H.location,tt);break;default:s.vertexAttrib1fv(H.location,tt)}}}}x()}function T(){C();for(let I in n){let D=n[I];for(let B in D){let P=D[B];for(let k in P){let q=P[k];for(let O in q)u(q[O].object),delete q[O];delete P[k]}}delete n[I]}}function w(I){if(n[I.id]===void 0)return;let D=n[I.id];for(let B in D){let P=D[B];for(let k in P){let q=P[k];for(let O in q)u(q[O].object),delete q[O];delete P[k]}}delete n[I.id]}function _(I){for(let D in n){let B=n[D];for(let P in B){let k=B[P];if(k[I.id]===void 0)continue;let q=k[I.id];for(let O in q)u(q[O].object),delete q[O];delete k[I.id]}}}function S(I){for(let D in n){let B=n[D],P=I.isInstancedMesh===!0?I.id:0,k=B[P];if(k!==void 0){for(let q in k){let O=k[q];for(let j in O)u(O[j].object),delete O[j];delete k[q]}delete B[P],Object.keys(B).length===0&&delete n[D]}}}function C(){R(),a=!0,r!==i&&(r=i,c(r.object))}function R(){i.geometry=null,i.program=null,i.wireframe=!1}return{setup:o,reset:C,resetDefaultState:R,dispose:T,releaseStatesOfGeometry:w,releaseStatesOfObject:S,releaseStatesOfProgram:_,initAttributes:y,enableAttribute:p,disableUnusedAttributes:x}}function pm(s,t,e){let n;function i(l){n=l}function r(l,c){s.drawArrays(n,l,c),e.update(c,n,1)}function a(l,c,u){u!==0&&(s.drawArraysInstanced(n,l,c,u),e.update(c,n,u))}function o(l,c,u){if(u===0)return;t.get("WEBGL_multi_draw").multiDrawArraysWEBGL(n,l,0,c,0,u);let d=0;for(let h=0;h<u;h++)d+=c[h];e.update(d,n,1)}this.setMode=i,this.render=r,this.renderInstances=a,this.renderMultiDraw=o}function mm(s,t,e,n){let i;function r(){if(i!==void 0)return i;if(t.has("EXT_texture_filter_anisotropic")===!0){let _=t.get("EXT_texture_filter_anisotropic");i=s.getParameter(_.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else i=0;return i}function a(_){return!(_!==wn&&n.convert(_)!==s.getParameter(s.IMPLEMENTATION_COLOR_READ_FORMAT))}function o(_){let S=_===bn&&(t.has("EXT_color_buffer_half_float")||t.has("EXT_color_buffer_float"));return!(_!==nn&&_!==mn&&!S&&n.convert(_)!==s.getParameter(s.IMPLEMENTATION_COLOR_READ_TYPE))}function l(_){if(_==="highp"){if(s.getShaderPrecisionFormat(s.VERTEX_SHADER,s.HIGH_FLOAT).precision>0&&s.getShaderPrecisionFormat(s.FRAGMENT_SHADER,s.HIGH_FLOAT).precision>0)return"highp";_="mediump"}return _==="mediump"&&s.getShaderPrecisionFormat(s.VERTEX_SHADER,s.MEDIUM_FLOAT).precision>0&&s.getShaderPrecisionFormat(s.FRAGMENT_SHADER,s.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}let c=e.precision!==void 0?e.precision:"highp",u=l(c);u!==c&&(Nt("WebGLRenderer:",c,"not supported, using",u,"instead."),c=u);let f=e.reversedDepthBuffer===!0&&t.has("EXT_clip_control"),d=e.logarithmicDepthBuffer===!0&&f===!1;e.reversedDepthBuffer===!0&&f===!1&&Nt("WebGLRenderer: Unable to use reversed depth buffer due to missing EXT_clip_control extension. Fallback to default depth buffer."),e.logarithmicDepthBuffer===!0&&f===!0&&Nt("WebGLRenderer: Logarithmic depth buffer is ignored when reversed depth buffer is enabled.");let h=s.getParameter(s.MAX_TEXTURE_IMAGE_UNITS),g=s.getParameter(s.MAX_VERTEX_TEXTURE_IMAGE_UNITS),y=s.getParameter(s.MAX_TEXTURE_SIZE),p=s.getParameter(s.MAX_CUBE_MAP_TEXTURE_SIZE),m=s.getParameter(s.MAX_VERTEX_ATTRIBS),x=s.getParameter(s.MAX_VERTEX_UNIFORM_VECTORS),M=s.getParameter(s.MAX_VARYING_VECTORS),v=s.getParameter(s.MAX_FRAGMENT_UNIFORM_VECTORS),T=s.getParameter(s.MAX_SAMPLES),w=s.getParameter(s.SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:r,getMaxPrecision:l,textureFormatReadable:a,textureTypeReadable:o,precision:c,logarithmicDepthBuffer:d,reversedDepthBuffer:f,maxTextures:h,maxVertexTextures:g,maxTextureSize:y,maxCubemapSize:p,maxAttributes:m,maxVertexUniforms:x,maxVaryings:M,maxFragmentUniforms:v,maxSamples:T,samples:w}}function gm(s){let t=this,e=null,n=0,i=!1,r=!1,a=new vn,o=new Bt,l={value:null,needsUpdate:!1};this.uniform=l,this.numPlanes=0,this.numIntersection=0,this.init=function(f,d){let h=f.length!==0||d||n!==0||i;return i=d,n=f.length,h},this.beginShadows=function(){r=!0,u(null)},this.endShadows=function(){r=!1},this.setGlobalState=function(f,d){e=u(f,d,0)},this.setState=function(f,d,h){let g=f.clippingPlanes,y=f.clipIntersection,p=f.clipShadows,m=s.get(f);if(!i||g===null||g.length===0||r&&!p)r?u(null):c();else{let x=r?0:n,M=x*4,v=m.clippingState||null;l.value=v,v=u(g,d,M,h);for(let T=0;T!==M;++T)v[T]=e[T];m.clippingState=v,this.numIntersection=y?this.numPlanes:0,this.numPlanes+=x}};function c(){l.value!==e&&(l.value=e,l.needsUpdate=n>0),t.numPlanes=n,t.numIntersection=0}function u(f,d,h,g){let y=f!==null?f.length:0,p=null;if(y!==0){if(p=l.value,g!==!0||p===null){let m=h+y*4,x=d.matrixWorldInverse;o.getNormalMatrix(x),(p===null||p.length<m)&&(p=new Float32Array(m));for(let M=0,v=h;M!==y;++M,v+=4)a.copy(f[M]).applyMatrix4(x,o),a.normal.toArray(p,v),p[v+3]=a.constant}l.value=p,l.needsUpdate=!0}return t.numPlanes=y,t.numIntersection=0,p}}var or=class extends on{constructor(t=1,e={}){super(t,t,e),this.isWebGLCubeRenderTarget=!0;let n={width:t,height:t,depth:1},i=[n,n,n,n,n,n];this.texture=new ks(i),this._setTextureOptions(e),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(t,e){this.texture.type=e.type,this.texture.colorSpace=e.colorSpace,this.texture.generateMipmaps=e.generateMipmaps,this.texture.minFilter=e.minFilter,this.texture.magFilter=e.magFilter;let n={uniforms:{tEquirect:{value:null}},vertexShader:`

				varying vec3 vWorldDirection;

				vec3 transformDirection( in vec3 dir, in mat4 matrix ) {

					return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );

				}

				void main() {

					vWorldDirection = transformDirection( position, modelMatrix );

					#include <begin_vertex>
					#include <project_vertex>

				}
			`,fragmentShader:`

				uniform sampler2D tEquirect;

				varying vec3 vWorldDirection;

				#include <common>

				void main() {

					vec3 direction = normalize( vWorldDirection );

					vec2 sampleUV = equirectUv( direction );

					gl_FragColor = texture2D( tEquirect, sampleUV );

				}
			`},i=new Me(5,5,5),r=new pn({name:"CubemapFromEquirect",uniforms:Di(n.uniforms),vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,side:He,blending:Ri});r.uniforms.tEquirect.value=e;let a=new Ft(i,r),o=e.minFilter;return e.minFilter===hn&&(e.minFilter=Qe),new os(1,10,this).update(t,a),e.minFilter=o,a.geometry.dispose(),a.material.dispose(),this}clear(t,e=!0,n=!0,i=!0){let r=t.getRenderTarget();for(let a=0;a<6;a++)t.setRenderTarget(this,a),t.clear(e,n,i);t.setRenderTarget(r)}},Nh=256,xm=3,_m=20,iu=256,su=16,ym=3,vm=new U,Mm=new vt,fs=class s{constructor(t){this._renderer=t,this._cubeSize=0,this._sourceTarget=null,this._cubeCamera=new os(1,10,null),this._boxMesh=new Ft(new Me(5,5,5),null),this._cubemapMaterial=null,this._equirectMaterial=null,this._blurMaterial=null,this._ggxMaterial=null,this._integrationMaterial=null}fromScene(t,e=0,n=.1,i=100,r={}){let{size:a=256,position:o=vm}=r,l=this._renderer;this._setSize(a);let c=this._allocateTarget(),u=this._getSourceTarget(!0);e>0&&(u.texture.mipmapsAutoUpdate=!1);let f=l.autoClear,d=l.autoClearColor,h=l.autoClearDepth,g=l.autoClearStencil,y=t.background;l.autoClear=!0,l.autoClearColor=!0,l.autoClearDepth=!0,l.autoClearStencil=!0,y===null&&(t.background=l.getClearColor(Mm));let p=new os(n,i,u);return p.position.copy(o),p.update(l,t),l.autoClear=f,l.autoClearColor=d,l.autoClearDepth=h,l.autoClearStencil=g,t.background=y,e>0&&(u.texture.mipmapsAutoUpdate=!0,this._blur(c,e)),this._applyPMREM(c),c}fromEquirectangular(t,e=null){return this._fromTexture(t,e)}fromCubemap(t,e=null){return this._fromTexture(t,e)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=Oh(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=Uh(),this._compileMaterial(this._equirectMaterial))}dispose(){this._sourceTarget!==null&&this._sourceTarget.dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose(),this._blurMaterial!==null&&this._blurMaterial.dispose(),this._ggxMaterial!==null&&this._ggxMaterial.dispose(),this._integrationMaterial!==null&&this._integrationMaterial.dispose(),this._boxMesh.geometry.dispose()}static lodToRoughness(t,e){return e>0?1-Math.sqrt(1-t/e):0}_setSize(t){this._cubeSize=Math.max(Nh,Ph(t))}_fromTexture(t,e){t.mapping===Ii||t.mapping===hs?this._setSize(t.image.length===0?Nh:t.image[0].width||t.image[0].image.width):this._setSize(t.image.width/4);let n=e||this._allocateTarget();return this._textureToCubemap(t),this._applyPMREM(n),n}_allocateTarget(){let t=this._cubeSize,e=Fh(t,!1,!1),n=Math.log2(t)-xm;for(let i=0;i<=n;i++)e.texture.mipmaps.push({width:t>>i,height:t>>i});return e.texture.name="PMREM",e.texture.isPMREMTexture=!0,e}_getSourceTarget(t=!1){let e=this._cubeSize,n=this._sourceTarget;return(n===null||n.width!==e||t&&n.depthBuffer===!1)&&(n!==null&&n.dispose(),this._sourceTarget=Fh(e,!0,t)),this._sourceTarget}_compileMaterial(t){this._boxMesh.material=t,this._renderer.compile(this._boxMesh,this._cubeCamera.children[0])}_renderCube(t,e,n){let i=this._boxMesh,r=this._cubeCamera;i.material=n,r.renderTarget=t,r.activeMipmapLevel=e;let a=t.width>>e;t.viewport.set(0,0,a,a),r.update(this._renderer,i),t.viewport.set(0,0,t.width,t.height)}_textureToCubemap(t){let e;t.mapping===Ii||t.mapping===hs?(this._cubemapMaterial===null&&(this._cubemapMaterial=Oh()),e=this._cubemapMaterial,e.uniforms.flipEnvMap.value=t.isRenderTargetTexture===!1?-1:1):(this._equirectMaterial===null&&(this._equirectMaterial=Uh()),e=this._equirectMaterial),e.uniforms.envMap.value=t,this._renderCube(this._getSourceTarget(),0,e)}_applyPMREM(t){this._ggxMaterial===null&&(this._ggxMaterial=Sm(),this._integrationMaterial=bm());let e=this._cubeSize,n=t.texture.mipmaps.length-1,i=this._ggxMaterial.uniforms;i.envMap.value=this._sourceTarget.texture;let r=this._integrationMaterial.uniforms;r.envMap.value=this._sourceTarget.texture,r.sourceLod.value=Math.log2(e/su);for(let a=0;a<=n;a++){let o=s.lodToRoughness(a,n);if(a>n-ym)r.roughness.value=o,this._renderCube(t,a,this._integrationMaterial);else{let l=o>0?Math.log2(e)+.5*Math.log2(6/(iu*Math.pow(o,4)))+.5:0;i.roughness.value=o,i.lodBias.value=l,this._renderCube(t,a,this._ggxMaterial)}}}_blur(t,e){this._blurMaterial===null&&(this._blurMaterial=wm());let n=this._blurMaterial,i=n.uniforms,r=this._sourceTarget;i.sigma.value=Math.min(e,Math.PI)/Math.SQRT2,i.envMap.value=r.texture,this._renderCube(t,0,n),i.envMap.value=t.texture,this._renderCube(r,0,n)}};function Fh(s,t,e){return new or(s,{minFilter:hn,generateMipmaps:t,type:bn,colorSpace:As,depthBuffer:e})}function lr(s,t,e){return new pn({name:s,uniforms:t,vertexShader:Wt.cube_vert,fragmentShader:e,side:He,blending:Ri,depthTest:!1,depthWrite:!1})}function Sm(){return lr("PMREMGGXConvolution",{envMap:{value:null},roughness:{value:0},lodBias:{value:0}},`

		#define GGX_SAMPLES ${iu}u

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float roughness;
		uniform float lodBias;

		#include <common>

		// Van der Corput radical inverse
		float radicalInverse_VdC( uint bits ) {

			bits = ( bits << 16u ) | ( bits >> 16u );
			bits = ( ( bits & 0x55555555u ) << 1u ) | ( ( bits & 0xAAAAAAAAu ) >> 1u );
			bits = ( ( bits & 0x33333333u ) << 2u ) | ( ( bits & 0xCCCCCCCCu ) >> 2u );
			bits = ( ( bits & 0x0F0F0F0Fu ) << 4u ) | ( ( bits & 0xF0F0F0F0u ) >> 4u );
			bits = ( ( bits & 0x00FF00FFu ) << 8u ) | ( ( bits & 0xFF00FF00u ) >> 8u );
			return float( bits ) * 2.3283064365386963e-10; // / 0x100000000

		}

		// Hammersley sequence
		vec2 hammersley( uint i, uint N ) {

			return vec2( float( i ) / float( N ), radicalInverse_VdC( i ) );

		}

		void main() {

			vec3 N = normalize( vWorldDirection );

			// For very low roughness, just sample the environment directly
			if ( roughness < 0.001 ) {

				gl_FragColor = vec4( textureLod( envMap, N, 0.0 ).rgb, 1.0 );
				return;

			}

			float alpha = roughness * roughness;
			float alpha2 = alpha * alpha;

			// Tangent space basis for VNDF sampling
			vec3 up = abs( N.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
			vec3 tangent = normalize( cross( up, N ) );
			vec3 bitangent = cross( N, tangent );

			vec3 prefilteredColor = vec3( 0.0 );
			float totalWeight = 0.0;

			for ( uint i = 0u; i < GGX_SAMPLES; i ++ ) {

				vec2 Xi = hammersley( i, GGX_SAMPLES );

				// With V = N, sample the reflected direction directly.
				float invQ = 1.0 / ( 1.0 - Xi.x + alpha2 * Xi.x );
				float NdotL = ( 1.0 - Xi.x - alpha2 * Xi.x ) * invQ;

				if ( NdotL > 0.0 ) {

					float phi = 2.0 * PI * Xi.y;
					float sinTheta = 2.0 * alpha * sqrt( Xi.x * ( 1.0 - Xi.x ) ) * invQ;
					vec3 L = N * NdotL + ( tangent * cos( phi ) + bitangent * sin( phi ) ) * sinTheta;

					// Match the source mip to the sample's solid angle. The terms
					// independent of the sample are precomputed in lodBias.
					float d = alpha2 * invQ;
					float lod = max( log2( d ) + lodBias, 0.0 );

					// Weight by NdotL for the split-sum approximation
					prefilteredColor += textureLod( envMap, L, lod ).rgb * NdotL;
					totalWeight += NdotL;

				}

			}

			gl_FragColor = vec4( prefilteredColor / totalWeight, 1.0 );

		}
	`)}function bm(){return lr("PMREMGGXIntegration",{envMap:{value:null},roughness:{value:0},sourceLod:{value:0},sourceSize:{value:su}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float roughness;
		uniform float sourceLod;
		uniform int sourceSize;

		void main() {

			vec3 N = normalize( vWorldDirection );

			float alpha = roughness * roughness;
			float alpha2 = alpha * alpha;

			float texelSize = 2.0 / float( sourceSize );

			vec3 prefilteredColor = vec3( 0.0 );
			float totalWeight = 0.0;

			// Pair opposite texels: only the one in N's hemisphere contributes.
			for ( int face = 0; face < 3; face ++ ) {

				for ( int y = 0; y < sourceSize; y ++ ) {

					for ( int x = 0; x < sourceSize; x ++ ) {

						vec2 uv = ( vec2( x, y ) + 0.5 ) * texelSize - 1.0;
						vec3 texelDirection = face == 0 ? vec3( 1.0, uv ) : ( face == 1 ? vec3( uv.x, 1.0, uv.y ) : vec3( uv, 1.0 ) );

						float invDistance = inversesqrt( 1.0 + dot( uv, uv ) );
						float NdotL = dot( N, texelDirection );
						texelDirection *= NdotL < 0.0 ? - 1.0 : 1.0;
						NdotL = abs( NdotL ) * invDistance;

						// With V = N, NdotH squared is ( 1 + NdotL ) / 2. Common factors
						// in the GGX distribution and texel solid angle cancel when normalized.
						float d = 1.0 + alpha2 + ( alpha2 - 1.0 ) * NdotL;
						float weight = NdotL * invDistance * invDistance * invDistance / ( d * d );

						prefilteredColor += textureLod( envMap, texelDirection, sourceLod ).rgb * weight;
						totalWeight += weight;

					}

				}

			}

			gl_FragColor = vec4( prefilteredColor / totalWeight, 1.0 );

		}
	`)}function wm(){return lr("PMREMSphericalGaussianBlur",{envMap:{value:null},sigma:{value:0}},`

		#define SAMPLES ${_m}
		#define GOLDEN_ANGLE 2.39996322973

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float sigma;

		#include <common>

		void main() {

			vec3 outputDirection = normalize( vWorldDirection );

			vec3 up = abs( outputDirection.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
			vec3 tangent = normalize( cross( up, outputDirection ) );
			vec3 bitangent = cross( outputDirection, tangent );

			// Truncate the kernel at three standard deviations or at the antipode.
			float thetaMax = min( 3.0 * sigma, PI );
			float truncation = 1.0 - exp( - 0.5 * thetaMax * thetaMax / ( sigma * sigma ) );

			vec3 accumColor = vec3( 0.0 );
			float accumWeight = 0.0;

			for ( int i = 0; i < SAMPLES; i ++ ) {

				// Stratified inverse-CDF sampling of the Gaussian, placed on a golden-angle spiral.
				float stratum = ( float( i ) + 0.5 ) / float( SAMPLES );
				float theta = sigma * sqrt( - 2.0 * log( 1.0 - stratum * truncation ) );
				float phi = float( i ) * GOLDEN_ANGLE;

				vec3 offset = cos( phi ) * tangent + sin( phi ) * bitangent;
				vec3 sampleDirection = cos( theta ) * outputDirection + sin( theta ) * offset;

				// Correct the planar sample density to solid angle.
				float weight = sin( theta ) / theta;

				accumColor += weight * textureLod( envMap, sampleDirection, 0.0 ).rgb;
				accumWeight += weight;

			}

			gl_FragColor = vec4( accumColor / accumWeight, 1.0 );

		}
	`)}function Uh(){return lr("PMREMEquirectangularToCubemap",{envMap:{value:null}},`

		varying vec3 vWorldDirection;

		uniform sampler2D envMap;

		#include <common>

		void main() {

			// Average four subpixel samples to preserve small, bright features.
			vec3 direction = normalize( vWorldDirection );
			vec3 dx = dFdx( direction ) * 0.25;
			vec3 dy = dFdy( direction ) * 0.25;

			vec3 color = textureLod( envMap, equirectUv( normalize( direction - dx - dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction + dx - dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction - dx + dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction + dx + dy ) ), 0.0 ).rgb;
			gl_FragColor = vec4( color * 0.25, 1.0 );

		}
	`)}function Oh(){return lr("PMREMCubemapToCubemap",{envMap:{value:null},flipEnvMap:{value:-1}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float flipEnvMap;

		void main() {

			gl_FragColor = vec4( textureCube( envMap, vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ) ).rgb, 1.0 );

		}
	`)}function Tm(s){let t=new WeakMap,e=new WeakMap,n=null;function i(d,h=!1){return d==null?null:h?a(d):r(d)}function r(d){if(d&&d.isTexture){let h=d.mapping;if(h===xa||h===_a)if(t.has(d)){let g=t.get(d).texture;return o(g,d.mapping)}else{let g=d.image;if(g&&g.height>0){let y=new or(g.height);return y.fromEquirectangularTexture(s,d),t.set(d,y),d.addEventListener("dispose",c),o(y.texture,d.mapping)}else return null}}return d}function a(d){if(d&&d.isTexture&&d.isPMREMTexture!==!0){let h=d.mapping,g=h===xa||h===_a,y=h===Ii||h===hs;if(g||y){let p=e.get(d),m=p!==void 0?p.texture.pmremVersion:0;if(d.isRenderTargetTexture&&d.pmremVersion!==m)return n===null&&(n=new fs(s)),p=g?n.fromEquirectangular(d,p):n.fromCubemap(d,p),p.texture.pmremVersion=d.pmremVersion,e.set(d,p),p.texture;if(p!==void 0)return p.texture;{let x=d.image;return g&&x&&x.height>0||y&&x&&l(x)?(n===null&&(n=new fs(s)),p=g?n.fromEquirectangular(d):n.fromCubemap(d),p.texture.pmremVersion=d.pmremVersion,e.set(d,p),d.addEventListener("dispose",u),p.texture):null}}}return d}function o(d,h){return h===xa?d.mapping=Ii:h===_a&&(d.mapping=hs),d}function l(d){let h=0,g=6;for(let y=0;y<g;y++)d[y]!==void 0&&h++;return h===g}function c(d){let h=d.target;h.removeEventListener("dispose",c);let g=t.get(h);g!==void 0&&(t.delete(h),g.dispose())}function u(d){let h=d.target;h.removeEventListener("dispose",u);let g=e.get(h);g!==void 0&&(e.delete(h),g.dispose())}function f(){t=new WeakMap,e=new WeakMap,n!==null&&(n.dispose(),n=null)}return{get:i,dispose:f}}function Em(s){let t={};function e(n){if(t[n]!==void 0)return t[n];let i=s.getExtension(n);return t[n]=i,i}return{has:function(n){return e(n)!==null},init:function(){e("EXT_color_buffer_float"),e("WEBGL_clip_cull_distance"),e("OES_texture_float_linear"),e("EXT_color_buffer_half_float"),e("WEBGL_multisampled_render_to_texture"),e("WEBGL_render_shared_exponent")},get:function(n){let i=e(n);return i===null&&yi("WebGLRenderer: "+n+" extension not supported."),i}}}function Am(s,t,e,n){let i={},r=new WeakMap,a=new FinalizationRegistry(g=>delete i[g]);function o(g){l(g.target)}function l(g){g.index!==null&&t.remove(g.index);for(let p in g.attributes)t.remove(g.attributes[p]);g.removeEventListener("dispose",o),delete i[g.id],a.unregister(g);let y=r.get(g);y&&(t.remove(y),r.delete(g)),n.releaseStatesOfGeometry(g),g.isInstancedBufferGeometry===!0&&delete g._maxInstanceCount,e.memory.geometries--}function c(g,y){return i[y.id]!==void 0||(y.addEventListener("dispose",o),i[y.id]=new WeakRef(y),a.register(y,y.id,y),e.memory.geometries++),y}function u(g){let y=g.attributes;for(let p in y)t.update(y[p],s.ARRAY_BUFFER)}function f(g){let y=g.index,p=g.attributes.position,m=0;if(p===void 0)return;let x=y!==null?y.array.length:p.array.length/3-1,M=p.count>=65535?Fs:Ns,v=new M(Math.ceil(x/3)*6,1),T=v.array;if(y!==null){let _=y.array;m=y.version;for(let S=0,C=0;S<x;S+=3){let R=_[S+0],I=_[S+1],D=_[S+2];T[C++]=R,T[C++]=I,T[C++]=I,T[C++]=D,T[C++]=D,T[C++]=R}}else{m=p.version;for(let _=0,S=0;_<x;_+=3){let C=_+0,R=_+1,I=_+2;T[S++]=C,T[S++]=R,T[S++]=R,T[S++]=I,T[S++]=I,T[S++]=C}}v.version=m;let w=r.get(g);w&&t.remove(w),r.set(g,v)}function d(g){let y=r.get(g);if(y){let p=g.index;p!==null&&y.version<p.version&&f(g)}else f(g);return r.get(g)}function h(){for(let g in i){let y=i[g].deref();y!==void 0&&l(y)}}return{get:c,update:u,getWireframeAttribute:d,dispose:h}}function Rm(s,t,e){let n;function i(f){n=f}let r,a;function o(f){r=f.type,a=f.bytesPerElement}function l(f,d){s.drawElements(n,d,r,f*a),e.update(d,n,1)}function c(f,d,h){h!==0&&(s.drawElementsInstanced(n,d,r,f*a,h),e.update(d,n,h))}function u(f,d,h){if(h===0)return;t.get("WEBGL_multi_draw").multiDrawElementsWEBGL(n,d,0,r,f,0,h);let y=0;for(let p=0;p<h;p++)y+=d[p];e.update(y,n,1)}this.setMode=i,this.setIndex=o,this.render=l,this.renderInstances=c,this.renderMultiDraw=u}function Cm(s){let t={geometries:0,textures:0},e={frame:0,calls:0,triangles:0,points:0,lines:0};function n(r,a,o){switch(e.calls++,a){case s.TRIANGLES:e.triangles+=o*(r/3);break;case s.LINES:e.lines+=o*(r/2);break;case s.LINE_STRIP:e.lines+=o*(r-1);break;case s.LINE_LOOP:e.lines+=o*r;break;case s.POINTS:e.points+=o*r;break;default:Ot("WebGLInfo: Unknown draw mode:",a);break}}function i(){e.calls=0,e.triangles=0,e.points=0,e.lines=0}return{memory:t,render:e,programs:null,autoReset:!0,reset:i,update:n}}function Pm(s,t,e){let n=new WeakMap,i=new ge;function r(a,o,l){let c=a.morphTargetInfluences,u=o.morphAttributes.position||o.morphAttributes.normal||o.morphAttributes.color,f=u!==void 0?u.length:0,d=n.get(o);if(d===void 0||d.count!==f){let C=function(){_.dispose(),n.delete(o),o.removeEventListener("dispose",C)};d!==void 0&&d.texture.dispose();let h=o.morphAttributes.position!==void 0,g=o.morphAttributes.normal!==void 0,y=o.morphAttributes.color!==void 0,p=o.morphAttributes.position||[],m=o.morphAttributes.normal||[],x=o.morphAttributes.color||[],M=0;h===!0&&(M=1),g===!0&&(M=2),y===!0&&(M=3);let v=o.attributes.position.count*M,T=1;v>t.maxTextureSize&&(T=Math.ceil(v/t.maxTextureSize),v=t.maxTextureSize);let w=new Float32Array(v*T*4*f),_=new Is(w,v,T,f);_.type=mn,_.needsUpdate=!0;let S=M*4;for(let R=0;R<f;R++){let I=p[R],D=m[R],B=x[R],P=v*T*4*R;for(let k=0;k<I.count;k++){let q=k*S;h===!0&&(i.fromBufferAttribute(I,k),w[P+q+0]=i.x,w[P+q+1]=i.y,w[P+q+2]=i.z,w[P+q+3]=0),g===!0&&(i.fromBufferAttribute(D,k),w[P+q+4]=i.x,w[P+q+5]=i.y,w[P+q+6]=i.z,w[P+q+7]=0),y===!0&&(i.fromBufferAttribute(B,k),w[P+q+8]=i.x,w[P+q+9]=i.y,w[P+q+10]=i.z,w[P+q+11]=B.itemSize===4?i.w:1)}}d={count:f,texture:_,size:new Vt(v,T)},n.set(o,d),o.addEventListener("dispose",C)}if(a.isInstancedMesh===!0&&a.morphTexture!==null)l.getUniforms().setValue(s,"morphTexture",a.morphTexture,e);else{let h=0;for(let y=0;y<c.length;y++)h+=c[y];let g=o.morphTargetsRelative?1:1-h;l.getUniforms().setValue(s,"morphTargetBaseInfluence",g),l.getUniforms().setValue(s,"morphTargetInfluences",c)}l.getUniforms().setValue(s,"morphTargetsTexture",d.texture,e),l.getUniforms().setValue(s,"morphTargetsTextureSize",d.size)}return{update:r}}function Im(s,t,e,n,i){let r=new WeakMap;function a(c){let u=i.render.frame,f=c.geometry,d=t.get(c,f);if(r.get(d)!==u&&(t.update(d),r.set(d,u)),c.isInstancedMesh&&(c.hasEventListener("dispose",l)===!1&&c.addEventListener("dispose",l),r.get(c)!==u&&(e.update(c.instanceMatrix,s.ARRAY_BUFFER),c.instanceColor!==null&&e.update(c.instanceColor,s.ARRAY_BUFFER),r.set(c,u))),c.isSkinnedMesh){let h=c.skeleton;r.get(h)!==u&&(h.update(),r.set(h,u))}return d}function o(){r=new WeakMap}function l(c){let u=c.target;u.removeEventListener("dispose",l),n.releaseStatesOfObject(u),e.remove(u.instanceMatrix),u.instanceColor!==null&&e.remove(u.instanceColor)}return{update:a,dispose:o}}var Lm={[gl]:"LINEAR_TONE_MAPPING",[xl]:"REINHARD_TONE_MAPPING",[_l]:"CINEON_TONE_MAPPING",[$s]:"ACES_FILMIC_TONE_MAPPING",[vl]:"AGX_TONE_MAPPING",[Ml]:"NEUTRAL_TONE_MAPPING",[yl]:"CUSTOM_TONE_MAPPING"};function Dm(s,t,e,n,i,r){let a=new on(t,e,{type:s,depthBuffer:i,stencilBuffer:r,samples:n?4:0,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,resolveDepthBuffer:!1,resolveStencilBuffer:!1}),o=null,l=null,c=null,u=new xe;u.setAttribute("position",new he([-1,3,0,-1,-1,0,3,-1,0],3)),u.setAttribute("uv",new he([0,2,0,0,2,0],2));let f=new na({uniforms:{tDiffuse:{value:null}},vertexShader:`
			precision highp float;

			uniform mat4 modelViewMatrix;
			uniform mat4 projectionMatrix;

			attribute vec3 position;
			attribute vec2 uv;

			varying vec2 vUv;

			void main() {
				vUv = uv;
				gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
			}`,fragmentShader:`
			precision highp float;

			uniform sampler2D tDiffuse;

			varying vec2 vUv;

			#include <tonemapping_pars_fragment>
			#include <colorspace_pars_fragment>

			void main() {
				gl_FragColor = texture2D( tDiffuse, vUv );

				#ifdef LINEAR_TONE_MAPPING
					gl_FragColor.rgb = LinearToneMapping( gl_FragColor.rgb );
				#elif defined( REINHARD_TONE_MAPPING )
					gl_FragColor.rgb = ReinhardToneMapping( gl_FragColor.rgb );
				#elif defined( CINEON_TONE_MAPPING )
					gl_FragColor.rgb = CineonToneMapping( gl_FragColor.rgb );
				#elif defined( ACES_FILMIC_TONE_MAPPING )
					gl_FragColor.rgb = ACESFilmicToneMapping( gl_FragColor.rgb );
				#elif defined( AGX_TONE_MAPPING )
					gl_FragColor.rgb = AgXToneMapping( gl_FragColor.rgb );
				#elif defined( NEUTRAL_TONE_MAPPING )
					gl_FragColor.rgb = NeutralToneMapping( gl_FragColor.rgb );
				#elif defined( CUSTOM_TONE_MAPPING )
					gl_FragColor.rgb = CustomToneMapping( gl_FragColor.rgb );
				#endif

				#ifdef SRGB_TRANSFER
					gl_FragColor = sRGBTransferOETF( gl_FragColor );
				#endif
			}`,depthTest:!1,depthWrite:!1}),d=new Ft(u,f),h=new Zs(-1,1,1,-1,0,1),g=null,y=null,p=!1,m,x=null,M=[],v=!1;this.setSize=function(T,w){a.setSize(T,w),o!==null&&o.setSize(T,w),l!==null&&l.setSize(T,w);for(let _=0;_<M.length;_++){let S=M[_];S.setSize&&S.setSize(T,w)}},this.setEffects=function(T){M=T,v=M.length>0&&M[0].isRenderPass===!0;let w=a.width,_=a.height;M.length>0&&o===null&&(o=new on(w,_,{type:bn,depthBuffer:!1,stencilBuffer:!1}),l=new on(w,_,{type:bn,depthBuffer:!1,stencilBuffer:!1}));let S=i===!0&&M.some(C=>C.needsDepthTexture===!0);S!==(a.depthTexture!==null)&&(S===!0&&c===null&&(c=new Yn(w,_),r===!0&&(c.format=Kn,c.type=Li)),a.dispose(),a.depthTexture=S?c:null,a.resolveDepthBuffer=S,a.storeMultisampledDepthBuffer=S);for(let C=0;C<M.length;C++){let R=M[C];R.setSize&&R.setSize(w,_),S&&R.needsDepthTexture===!0&&R.setDepthTexture&&R.setDepthTexture(c)}},this.begin=function(T,w){if(p||T.toneMapping===Ln&&M.length===0)return!1;if(x=w,w!==null){let _=w.width,S=w.height;(a.width!==_||a.height!==S)&&this.setSize(_,S)}return v===!1&&T.setRenderTarget(a),m=T.toneMapping,T.toneMapping=Ln,!0},this.hasRenderPass=function(){return v},this.end=function(T,w){T.toneMapping=m,p=!0;let _=a,S=o;for(let C=0;C<M.length;C++){let R=M[C];R.enabled!==!1&&(R.render(T,S,_,w),R.needsSwap!==!1&&(_=S,S=S===o?l:o))}if(g!==T.outputColorSpace||y!==T.toneMapping){g=T.outputColorSpace,y=T.toneMapping,f.defines={},Kt.getTransfer(g)===ae&&(f.defines.SRGB_TRANSFER="");let C=Lm[y];C&&(f.defines[C]=""),f.needsUpdate=!0}f.uniforms.tDiffuse.value=_.texture,T.setRenderTarget(x),T.render(d,h),x=null,p=!1},this.isCompositing=function(){return p},this.dispose=function(){a.dispose(),o!==null&&o.dispose(),l!==null&&l.dispose(),u.dispose(),f.dispose()}}var ru=new Ge,au=new Yn(1,1),ou=new zs(1),lu=new Is,cu=new jr,hu=new ks,Bh=[],kh=[],zh=new Float32Array(16),Gh=new Float32Array(9),Hh=new Float32Array(4);function ps(s,t,e){let n=s[0];if(n<=0||n>0)return s;let i=t*e,r=Bh[i];if(r===void 0&&(r=new Float32Array(i),Bh[i]=r),t!==0){n.toArray(r,0);for(let a=1,o=0;a!==t;++a)o+=e,s[a].toArray(r,o)}return r}function Ce(s,t){if(s.length!==t.length)return!1;for(let e=0,n=s.length;e<n;e++)if(s[e]!==t[e])return!1;return!0}function Pe(s,t){for(let e=0,n=t.length;e<n;e++)s[e]=t[e]}function co(s,t){let e=kh[t];e===void 0&&(e=new Int32Array(t),kh[t]=e);for(let n=0;n!==t;++n)e[n]=s.allocateTextureUnit();return e}function Nm(s,t){let e=this.cache;e[0]!==t&&(s.uniform1f(this.addr,t),e[0]=t)}function Fm(s,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(s.uniform2f(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(Ce(e,t))return;s.uniform2fv(this.addr,t),Pe(e,t)}}function Um(s,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(s.uniform3f(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else if(t.r!==void 0)(e[0]!==t.r||e[1]!==t.g||e[2]!==t.b)&&(s.uniform3f(this.addr,t.r,t.g,t.b),e[0]=t.r,e[1]=t.g,e[2]=t.b);else{if(Ce(e,t))return;s.uniform3fv(this.addr,t),Pe(e,t)}}function Om(s,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(s.uniform4f(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(Ce(e,t))return;s.uniform4fv(this.addr,t),Pe(e,t)}}function Bm(s,t){let e=this.cache,n=t.elements;if(n===void 0){if(Ce(e,t))return;s.uniformMatrix2fv(this.addr,!1,t),Pe(e,t)}else{if(Ce(e,n))return;Hh.set(n),s.uniformMatrix2fv(this.addr,!1,Hh),Pe(e,n)}}function km(s,t){let e=this.cache,n=t.elements;if(n===void 0){if(Ce(e,t))return;s.uniformMatrix3fv(this.addr,!1,t),Pe(e,t)}else{if(Ce(e,n))return;Gh.set(n),s.uniformMatrix3fv(this.addr,!1,Gh),Pe(e,n)}}function zm(s,t){let e=this.cache,n=t.elements;if(n===void 0){if(Ce(e,t))return;s.uniformMatrix4fv(this.addr,!1,t),Pe(e,t)}else{if(Ce(e,n))return;zh.set(n),s.uniformMatrix4fv(this.addr,!1,zh),Pe(e,n)}}function Gm(s,t){let e=this.cache;e[0]!==t&&(s.uniform1i(this.addr,t),e[0]=t)}function Hm(s,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(s.uniform2i(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(Ce(e,t))return;s.uniform2iv(this.addr,t),Pe(e,t)}}function Vm(s,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(s.uniform3i(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else{if(Ce(e,t))return;s.uniform3iv(this.addr,t),Pe(e,t)}}function Wm(s,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(s.uniform4i(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(Ce(e,t))return;s.uniform4iv(this.addr,t),Pe(e,t)}}function qm(s,t){let e=this.cache;e[0]!==t&&(s.uniform1ui(this.addr,t),e[0]=t)}function Xm(s,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(s.uniform2ui(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(Ce(e,t))return;s.uniform2uiv(this.addr,t),Pe(e,t)}}function Ym(s,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(s.uniform3ui(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else{if(Ce(e,t))return;s.uniform3uiv(this.addr,t),Pe(e,t)}}function Km(s,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(s.uniform4ui(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(Ce(e,t))return;s.uniform4uiv(this.addr,t),Pe(e,t)}}function ho(s){return s.version===0&&(s.compareFunction=Il,s.needsUpdate=!0),s}function Zm(s,t,e){let n=this.cache,i=e.allocateTextureUnit();n[0]!==i&&(s.uniform1i(this.addr,i),n[0]=i);let r;this.type===s.SAMPLER_2D_SHADOW?r=ho(au):r=ru,e.setTexture2D(t||r,i)}function $m(s,t,e){let n=this.cache,i=e.allocateTextureUnit();n[0]!==i&&(s.uniform1i(this.addr,i),n[0]=i),e.setTexture3D(t||cu,i)}function Jm(s,t,e){let n=this.cache,i=e.allocateTextureUnit();n[0]!==i&&(s.uniform1i(this.addr,i),n[0]=i);let r;this.type===s.SAMPLER_CUBE_SHADOW?r=ho(ou):r=hu,e.setTextureCube(t||r,i)}function Qm(s,t,e){let n=this.cache,i=e.allocateTextureUnit();n[0]!==i&&(s.uniform1i(this.addr,i),n[0]=i),e.setTexture2DArray(t||lu,i)}function jm(s){switch(s){case 5126:return Nm;case 35664:return Fm;case 35665:return Um;case 35666:return Om;case 35674:return Bm;case 35675:return km;case 35676:return zm;case 5124:case 35670:return Gm;case 35667:case 35671:return Hm;case 35668:case 35672:return Vm;case 35669:case 35673:return Wm;case 5125:return qm;case 36294:return Xm;case 36295:return Ym;case 36296:return Km;case 35678:case 36198:case 36298:case 36306:case 35682:return Zm;case 35679:case 36299:case 36307:return $m;case 35680:case 36300:case 36308:case 36293:return Jm;case 36289:case 36303:case 36311:case 36292:return Qm}}function t0(s,t){s.uniform1fv(this.addr,t)}function e0(s,t){let e=ps(t,this.size,2);s.uniform2fv(this.addr,e)}function n0(s,t){let e=ps(t,this.size,3);s.uniform3fv(this.addr,e)}function i0(s,t){let e=ps(t,this.size,4);s.uniform4fv(this.addr,e)}function s0(s,t){let e=ps(t,this.size,4);s.uniformMatrix2fv(this.addr,!1,e)}function r0(s,t){let e=ps(t,this.size,9);s.uniformMatrix3fv(this.addr,!1,e)}function a0(s,t){let e=ps(t,this.size,16);s.uniformMatrix4fv(this.addr,!1,e)}function o0(s,t){s.uniform1iv(this.addr,t)}function l0(s,t){s.uniform2iv(this.addr,t)}function c0(s,t){s.uniform3iv(this.addr,t)}function h0(s,t){s.uniform4iv(this.addr,t)}function u0(s,t){s.uniform1uiv(this.addr,t)}function d0(s,t){s.uniform2uiv(this.addr,t)}function f0(s,t){s.uniform3uiv(this.addr,t)}function p0(s,t){s.uniform4uiv(this.addr,t)}function m0(s,t,e){let n=this.cache,i=t.length,r=co(e,i);Ce(n,r)||(s.uniform1iv(this.addr,r),Pe(n,r));let a;this.type===s.SAMPLER_2D_SHADOW?a=ho(au):a=ru;for(let o=0;o!==i;++o)e.setTexture2D(t[o]||a,r[o])}function g0(s,t,e){let n=this.cache,i=t.length,r=co(e,i);Ce(n,r)||(s.uniform1iv(this.addr,r),Pe(n,r));for(let a=0;a!==i;++a)e.setTexture3D(t[a]||cu,r[a])}function x0(s,t,e){let n=this.cache,i=t.length,r=co(e,i);Ce(n,r)||(s.uniform1iv(this.addr,r),Pe(n,r));let a;this.type===s.SAMPLER_CUBE_SHADOW?a=ho(ou):a=hu;for(let o=0;o!==i;++o)e.setTextureCube(t[o]||a,r[o])}function _0(s,t,e){let n=this.cache,i=t.length,r=co(e,i);Ce(n,r)||(s.uniform1iv(this.addr,r),Pe(n,r));for(let a=0;a!==i;++a)e.setTexture2DArray(t[a]||lu,r[a])}function y0(s){switch(s){case 5126:return t0;case 35664:return e0;case 35665:return n0;case 35666:return i0;case 35674:return s0;case 35675:return r0;case 35676:return a0;case 5124:case 35670:return o0;case 35667:case 35671:return l0;case 35668:case 35672:return c0;case 35669:case 35673:return h0;case 5125:return u0;case 36294:return d0;case 36295:return f0;case 36296:return p0;case 35678:case 36198:case 36298:case 36306:case 35682:return m0;case 35679:case 36299:case 36307:return g0;case 35680:case 36300:case 36308:case 36293:return x0;case 36289:case 36303:case 36311:case 36292:return _0}}var Xl=class{constructor(t,e,n){this.id=t,this.addr=n,this.cache=[],this.type=e.type,this.setValue=jm(e.type)}},Yl=class{constructor(t,e,n){this.id=t,this.addr=n,this.cache=[],this.type=e.type,this.size=e.size,this.setValue=y0(e.type)}},Kl=class{constructor(t){this.id=t,this.seq=[],this.map={}}setValue(t,e,n){let i=this.seq;for(let r=0,a=i.length;r!==a;++r){let o=i[r];o.setValue(t,e[o.id],n)}}},Wl=/(\w+)(\])?(\[|\.)?/g;function Vh(s,t){s.seq.push(t),s.map[t.id]=t}function v0(s,t,e){let n=s.name,i=n.length;for(Wl.lastIndex=0;;){let r=Wl.exec(n),a=Wl.lastIndex,o=r[1],l=r[2]==="]",c=r[3];if(l&&(o=o|0),c===void 0||c==="["&&a+2===i){Vh(e,c===void 0?new Xl(o,s,t):new Yl(o,s,t));break}else{let f=e.map[o];f===void 0&&(f=new Kl(o),Vh(e,f)),e=f}}}var ds=class{constructor(t,e){this.seq=[],this.map={};let n=t.getProgramParameter(e,t.ACTIVE_UNIFORMS);for(let a=0;a<n;++a){let o=t.getActiveUniform(e,a),l=t.getUniformLocation(e,o.name);v0(o,l,this)}let i=[],r=[];for(let a of this.seq)a.type===t.SAMPLER_2D_SHADOW||a.type===t.SAMPLER_CUBE_SHADOW||a.type===t.SAMPLER_2D_ARRAY_SHADOW?i.push(a):r.push(a);i.length>0&&(this.seq=i.concat(r))}setValue(t,e,n,i){let r=this.map[e];r!==void 0&&r.setValue(t,n,i)}setOptional(t,e,n){let i=e[n];i!==void 0&&this.setValue(t,n,i)}static upload(t,e,n,i){for(let r=0,a=e.length;r!==a;++r){let o=e[r],l=n[o.id];l.needsUpdate!==!1&&o.setValue(t,l.value,i)}}static seqWithValue(t,e){let n=[];for(let i=0,r=t.length;i!==r;++i){let a=t[i];a.id in e&&n.push(a)}return n}};function Wh(s,t,e){let n=s.createShader(t);return s.shaderSource(n,e),s.compileShader(n),n}var M0=37297,S0=0;function b0(s,t){let e=s.split(`
`),n=[],i=Math.max(t-6,0),r=Math.min(t+6,e.length);for(let a=i;a<r;a++){let o=a+1;n.push(`${o===t?">":" "} ${o}: ${e[a]}`)}return n.join(`
`)}var qh=new Bt;function w0(s){Kt._getMatrix(qh,Kt.workingColorSpace,s);let t=`mat3( ${qh.elements.map(e=>e.toFixed(4))} )`;switch(Kt.getTransfer(s)){case Rs:return[t,"LinearTransferOETF"];case ae:return[t,"sRGBTransferOETF"];default:return Nt("WebGLProgram: Unsupported color space: ",s),[t,"LinearTransferOETF"]}}function Xh(s,t,e){let n=s.getShaderParameter(t,s.COMPILE_STATUS),r=(s.getShaderInfoLog(t)||"").trim();if(n&&r==="")return"";let a=/ERROR: 0:(\d+)/.exec(r);if(a){let o=parseInt(a[1]);return e.toUpperCase()+`

`+r+`

`+b0(s.getShaderSource(t),o)}else return r}function T0(s,t){let e=w0(t);return[`vec4 ${s}( vec4 value ) {`,`	return ${e[1]}( vec4( ${e[0]} * value.rgb, value.a ) );`,"}"].join(`
`)}var E0={[gl]:"Linear",[xl]:"Reinhard",[_l]:"Cineon",[$s]:"ACESFilmic",[vl]:"AgX",[Ml]:"Neutral",[yl]:"Custom"};function A0(s,t){let e=E0[t];return e===void 0?(Nt("WebGLProgram: Unsupported toneMapping:",t),"vec3 "+s+"( vec3 color ) { return LinearToneMapping( color ); }"):"vec3 "+s+"( vec3 color ) { return "+e+"ToneMapping( color ); }"}var oo=new U;function R0(){Kt.getLuminanceCoefficients(oo);let s=oo.x.toFixed(4),t=oo.y.toFixed(4),e=oo.z.toFixed(4);return["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${s}, ${t}, ${e} );`,"	return dot( weights, rgb );","}"].join(`
`)}function C0(s){return[s.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",s.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(ar).join(`
`)}function P0(s){let t=[];for(let e in s){let n=s[e];n!==!1&&t.push("#define "+e+" "+n)}return t.join(`
`)}function I0(s,t){let e={},n=s.getProgramParameter(t,s.ACTIVE_ATTRIBUTES);for(let i=0;i<n;i++){let r=s.getActiveAttrib(t,i),a=r.name,o=1;r.type===s.FLOAT_MAT2&&(o=2),r.type===s.FLOAT_MAT3&&(o=3),r.type===s.FLOAT_MAT4&&(o=4),e[a]={type:r.type,location:s.getAttribLocation(t,a),locationSize:o}}return e}function ar(s){return s!==""}function Yh(s,t){let e=t.numSpotLightShadows+t.numSpotLightMaps-t.numSpotLightShadowsWithMaps;return s.replace(/NUM_SUN_LIGHTS/g,t.numSunLights).replace(/NUM_DIR_LIGHTS/g,t.numDirLights).replace(/NUM_SPOT_LIGHTS/g,t.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,t.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,e).replace(/NUM_RECT_AREA_LIGHTS/g,t.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,t.numPointLights).replace(/NUM_HEMI_LIGHTS/g,t.numHemiLights).replace(/NUM_SUN_LIGHT_SHADOWS/g,t.numSunLightShadows).replace(/NUM_DIR_LIGHT_SHADOWS/g,t.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,t.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,t.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,t.numPointLightShadows).replace(/NUM_LIGHT_PROBE_GRIDS/g,t.numLightProbeGrids)}function Kh(s,t){return s.replace(/NUM_CLIPPING_PLANES/g,t.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,t.numClippingPlanes-t.numClipIntersection)}var L0=/^[ \t]*#include +<([\w\d./]+)>/gm;function Zl(s){return s.replace(L0,D0)}function D0(s,t){let e=Wt[t];if(e===void 0)throw new Error("THREE.WebGLProgram: Can not resolve #include <"+t+">");return Zl(e)}var N0=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function Zh(s){return s.replace(N0,F0)}function F0(s,t,e,n){let i="";for(let r=parseInt(t);r<parseInt(e);r++)i+=n.replace(/\[\s*i\s*\]/g,"[ "+r+" ]").replace(/UNROLLED_LOOP_INDEX/g,r);return i}function $h(s){let t=`precision ${s.precision} float;
	precision ${s.precision} int;
	precision ${s.precision} sampler2D;
	precision ${s.precision} samplerCube;
	precision ${s.precision} sampler3D;
	precision ${s.precision} sampler2DArray;
	precision ${s.precision} sampler2DShadow;
	precision ${s.precision} samplerCubeShadow;
	precision ${s.precision} sampler2DArrayShadow;
	precision ${s.precision} isampler2D;
	precision ${s.precision} isampler3D;
	precision ${s.precision} isamplerCube;
	precision ${s.precision} isampler2DArray;
	precision ${s.precision} usampler2D;
	precision ${s.precision} usampler3D;
	precision ${s.precision} usamplerCube;
	precision ${s.precision} usampler2DArray;
	`;return s.precision==="highp"?t+=`
#define HIGH_PRECISION`:s.precision==="mediump"?t+=`
#define MEDIUM_PRECISION`:s.precision==="lowp"&&(t+=`
#define LOW_PRECISION`),t}var U0={[Ai]:"SHADOWMAP_TYPE_PCF",[ls]:"SHADOWMAP_TYPE_VSM"};function O0(s){return U0[s.shadowMapType]||"SHADOWMAP_TYPE_BASIC"}var B0={[hs]:"ENVMAP_MODE_REFRACTION"};function k0(s){return s.envMap===!1?"ENVMAP_MODE_REFLECTION":B0[s.envMapMode]||"ENVMAP_MODE_REFLECTION"}var z0={[ml]:"ENVMAP_BLENDING_MULTIPLY",[ph]:"ENVMAP_BLENDING_MIX",[mh]:"ENVMAP_BLENDING_ADD"};function G0(s){return s.envMap===!1?"ENVMAP_BLENDING_NONE":z0[s.combine]||"ENVMAP_BLENDING_NONE"}function H0(s,t,e,n){let i=s.getContext(),r=e.defines,a=e.vertexShader,o=e.fragmentShader,l=O0(e),c=e.envMapPMREM===!0?"ENVMAP_TYPE_PMREM":"ENVMAP_TYPE_CUBE",u=k0(e),f=G0(e),d=C0(e),h=P0(r),g=i.createProgram(),y,p,m=e.glslVersion?"#version "+e.glslVersion+`
`:"";e.isRawShaderMaterial?(y=["#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,h].filter(ar).join(`
`),y.length>0&&(y+=`
`),p=["#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,h].filter(ar).join(`
`),p.length>0&&(p+=`
`)):(y=[$h(e),"#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,h,e.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",e.batching?"#define USE_BATCHING":"",e.batchingColor?"#define USE_BATCHING_COLOR":"",e.instancing?"#define USE_INSTANCING":"",e.instancingColor?"#define USE_INSTANCING_COLOR":"",e.instancingMorph?"#define USE_INSTANCING_MORPH":"",e.useFog&&e.fog?"#define USE_FOG":"",e.useFog&&e.fogExp2?"#define FOG_EXP2":"",e.map?"#define USE_MAP":"",e.envMap?"#define USE_ENVMAP":"",e.envMap?"#define "+u:"",e.lightMap?"#define USE_LIGHTMAP":"",e.aoMap?"#define USE_AOMAP":"",e.bumpMap?"#define USE_BUMPMAP":"",e.normalMap?"#define USE_NORMALMAP":"",e.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",e.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",e.displacementMap?"#define USE_DISPLACEMENTMAP":"",e.emissiveMap?"#define USE_EMISSIVEMAP":"",e.anisotropy?"#define USE_ANISOTROPY":"",e.anisotropyMap?"#define USE_ANISOTROPYMAP":"",e.clearcoatMap?"#define USE_CLEARCOATMAP":"",e.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",e.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",e.diffuseRoughnessMap?"#define USE_DIFFUSE_ROUGHNESSMAP":"",e.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",e.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",e.specularMap?"#define USE_SPECULARMAP":"",e.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",e.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",e.roughnessMap?"#define USE_ROUGHNESSMAP":"",e.metalnessMap?"#define USE_METALNESSMAP":"",e.alphaMap?"#define USE_ALPHAMAP":"",e.alphaHash?"#define USE_ALPHAHASH":"",e.transmission?"#define USE_TRANSMISSION":"",e.transmissionMap?"#define USE_TRANSMISSIONMAP":"",e.thicknessMap?"#define USE_THICKNESSMAP":"",e.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",e.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",e.mapUv?"#define MAP_UV "+e.mapUv:"",e.alphaMapUv?"#define ALPHAMAP_UV "+e.alphaMapUv:"",e.lightMapUv?"#define LIGHTMAP_UV "+e.lightMapUv:"",e.aoMapUv?"#define AOMAP_UV "+e.aoMapUv:"",e.emissiveMapUv?"#define EMISSIVEMAP_UV "+e.emissiveMapUv:"",e.bumpMapUv?"#define BUMPMAP_UV "+e.bumpMapUv:"",e.normalMapUv?"#define NORMALMAP_UV "+e.normalMapUv:"",e.displacementMapUv?"#define DISPLACEMENTMAP_UV "+e.displacementMapUv:"",e.metalnessMapUv?"#define METALNESSMAP_UV "+e.metalnessMapUv:"",e.roughnessMapUv?"#define ROUGHNESSMAP_UV "+e.roughnessMapUv:"",e.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+e.anisotropyMapUv:"",e.clearcoatMapUv?"#define CLEARCOATMAP_UV "+e.clearcoatMapUv:"",e.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+e.clearcoatNormalMapUv:"",e.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+e.clearcoatRoughnessMapUv:"",e.diffuseRoughnessMapUv?"#define DIFFUSE_ROUGHNESSMAP_UV "+e.diffuseRoughnessMapUv:"",e.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+e.iridescenceMapUv:"",e.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+e.iridescenceThicknessMapUv:"",e.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+e.sheenColorMapUv:"",e.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+e.sheenRoughnessMapUv:"",e.specularMapUv?"#define SPECULARMAP_UV "+e.specularMapUv:"",e.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+e.specularColorMapUv:"",e.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+e.specularIntensityMapUv:"",e.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+e.transmissionMapUv:"",e.thicknessMapUv?"#define THICKNESSMAP_UV "+e.thicknessMapUv:"",e.vertexTangents&&e.flatShading===!1?"#define USE_TANGENT":"",e.vertexNormals?"#define HAS_NORMAL":"",e.vertexColors?"#define USE_COLOR":"",e.vertexAlphas?"#define USE_COLOR_ALPHA":"",e.vertexUv1s?"#define USE_UV1":"",e.vertexUv2s?"#define USE_UV2":"",e.vertexUv3s?"#define USE_UV3":"",e.pointsUvs?"#define USE_POINTS_UV":"",e.flatShading?"#define FLAT_SHADED":"",e.skinning?"#define USE_SKINNING":"",e.morphTargets?"#define USE_MORPHTARGETS":"",e.morphNormals&&e.flatShading===!1?"#define USE_MORPHNORMALS":"",e.morphColors?"#define USE_MORPHCOLORS":"",e.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+e.morphTextureStride:"",e.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+e.morphTargetsCount:"",e.doubleSided?"#define DOUBLE_SIDED":"",e.flipSided?"#define FLIP_SIDED":"",e.shadowMapEnabled?"#define USE_SHADOWMAP":"",e.shadowMapEnabled?"#define "+l:"",e.sizeAttenuation?"#define USE_SIZEATTENUATION":"",e.numLightProbes>0?"#define USE_LIGHT_PROBES":"",e.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",e.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","	attribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","	attribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","	uniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","	attribute vec2 uv1;","#endif","#ifdef USE_UV2","	attribute vec2 uv2;","#endif","#ifdef USE_UV3","	attribute vec2 uv3;","#endif","#ifdef USE_TANGENT","	attribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","	attribute vec4 color;","#elif defined( USE_COLOR )","	attribute vec3 color;","#endif","#ifdef USE_SKINNING","	attribute vec4 skinIndex;","	attribute vec4 skinWeight;","#endif",`
`].filter(ar).join(`
`),p=[$h(e),"#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,h,e.useFog&&e.fog?"#define USE_FOG":"",e.useFog&&e.fogExp2?"#define FOG_EXP2":"",e.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",e.map?"#define USE_MAP":"",e.matcap?"#define USE_MATCAP":"",e.envMap?"#define USE_ENVMAP":"",e.envMap?"#define "+c:"",e.envMap?"#define "+u:"",e.envMap?"#define "+f:"",e.envMapPMREM?"#define ENVMAP_MAX_LOD "+e.envMapMaxLod+".0":"",e.envMapPMREM?"#define ENVMAP_SIZE "+e.envMapSize+".0":"",e.lightMap?"#define USE_LIGHTMAP":"",e.aoMap?"#define USE_AOMAP":"",e.bumpMap?"#define USE_BUMPMAP":"",e.normalMap?"#define USE_NORMALMAP":"",e.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",e.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",e.packedNormalMap?"#define USE_PACKED_NORMALMAP":"",e.emissiveMap?"#define USE_EMISSIVEMAP":"",e.anisotropy?"#define USE_ANISOTROPY":"",e.anisotropyMap?"#define USE_ANISOTROPYMAP":"",e.clearcoat?"#define USE_CLEARCOAT":"",e.clearcoatMap?"#define USE_CLEARCOATMAP":"",e.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",e.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",e.diffuseRoughness?"#define USE_DIFFUSE_ROUGHNESS":"",e.diffuseRoughnessMap?"#define USE_DIFFUSE_ROUGHNESSMAP":"",e.dispersion?"#define USE_DISPERSION":"",e.retroreflection?"#define USE_RETROREFLECTION":"",e.iridescence?"#define USE_IRIDESCENCE":"",e.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",e.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",e.specularMap?"#define USE_SPECULARMAP":"",e.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",e.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",e.roughnessMap?"#define USE_ROUGHNESSMAP":"",e.metalnessMap?"#define USE_METALNESSMAP":"",e.alphaMap?"#define USE_ALPHAMAP":"",e.alphaTest?"#define USE_ALPHATEST":"",e.alphaHash?"#define USE_ALPHAHASH":"",e.sheen?"#define USE_SHEEN":"",e.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",e.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",e.transmission?"#define USE_TRANSMISSION":"",e.transmissionMap?"#define USE_TRANSMISSIONMAP":"",e.thicknessMap?"#define USE_THICKNESSMAP":"",e.vertexTangents&&e.flatShading===!1?"#define USE_TANGENT":"",e.vertexColors||e.instancingColor?"#define USE_COLOR":"",e.vertexAlphas||e.batchingColor?"#define USE_COLOR_ALPHA":"",e.vertexUv1s?"#define USE_UV1":"",e.vertexUv2s?"#define USE_UV2":"",e.vertexUv3s?"#define USE_UV3":"",e.pointsUvs?"#define USE_POINTS_UV":"",e.gradientMap?"#define USE_GRADIENTMAP":"",e.flatShading?"#define FLAT_SHADED":"",e.doubleSided?"#define DOUBLE_SIDED":"",e.flipSided?"#define FLIP_SIDED":"",e.shadowMapEnabled?"#define USE_SHADOWMAP":"",e.shadowMapEnabled?"#define "+l:"",e.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",e.numLightProbes>0?"#define USE_LIGHT_PROBES":"",e.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",e.decodeVideoTextureEmissive?"#define DECODE_VIDEO_TEXTURE_EMISSIVE":"",e.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",e.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",e.toneMapping!==Ln?"#define TONE_MAPPING":"",e.toneMapping!==Ln?Wt.tonemapping_pars_fragment:"",e.toneMapping!==Ln?A0("toneMapping",e.toneMapping):"",e.dithering?"#define DITHERING":"",e.opaque?"#define OPAQUE":"",Wt.colorspace_pars_fragment,T0("linearToOutputTexel",e.outputColorSpace),R0(),e.useDepthPacking?"#define DEPTH_PACKING "+e.depthPacking:"",`
`].filter(ar).join(`
`)),a=Zl(a),a=Yh(a,e),a=Kh(a,e),o=Zl(o),o=Yh(o,e),o=Kh(o,e),a=Zh(a),o=Zh(o),e.isRawShaderMaterial!==!0&&(m=`#version 300 es
`,y=[d,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+y,p=["#define varying in",e.glslVersion===Ll?"":"layout(location = 0) out highp vec4 pc_fragColor;",e.glslVersion===Ll?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+p);let x=m+y+a,M=m+p+o,v=Wh(i,i.VERTEX_SHADER,x),T=Wh(i,i.FRAGMENT_SHADER,M);i.attachShader(g,v),i.attachShader(g,T),e.index0AttributeName!==void 0?i.bindAttribLocation(g,0,e.index0AttributeName):e.hasPositionAttribute===!0&&i.bindAttribLocation(g,0,"position"),i.linkProgram(g);function w(R){if(s.debug.checkShaderErrors){let I=i.getProgramInfoLog(g)||"",D=i.getShaderInfoLog(v)||"",B=i.getShaderInfoLog(T)||"",P=I.trim(),k=D.trim(),q=B.trim(),O=!0,j=!0;if(i.getProgramParameter(g,i.LINK_STATUS)===!1)if(O=!1,typeof s.debug.onShaderError=="function")s.debug.onShaderError(i,g,v,T);else{let H=Xh(i,v,"vertex"),$=Xh(i,T,"fragment");Ot("WebGLProgram: Shader Error "+i.getError()+" - VALIDATE_STATUS "+i.getProgramParameter(g,i.VALIDATE_STATUS)+`

Material Name: `+R.name+`
Material Type: `+R.type+`

Program Info Log: `+P+`
`+H+`
`+$)}else P!==""?Nt("WebGLProgram: Program Info Log:",P):(k===""||q==="")&&(j=!1);j&&(R.diagnostics={runnable:O,programLog:P,vertexShader:{log:k,prefix:y},fragmentShader:{log:q,prefix:p}})}i.deleteShader(v),i.deleteShader(T),_=new ds(i,g),S=I0(i,g)}let _;this.getUniforms=function(){return _===void 0&&w(this),_};let S;this.getAttributes=function(){return S===void 0&&w(this),S};let C=e.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return C===!1&&(C=i.getProgramParameter(g,M0)),C},this.destroy=function(){n.releaseStatesOfProgram(this),i.deleteProgram(g),this.program=void 0},this.type=e.shaderType,this.name=e.shaderName,this.id=S0++,this.cacheKey=t,this.usedTimes=1,this.program=g,this.vertexShader=v,this.fragmentShader=T,this}var V0=0,$l=class{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(t,e,n){let i=this._getShaderCacheForMaterial(t);return i.has(e)===!1&&(i.add(e),e.usedTimes++),i.has(n)===!1&&(i.add(n),n.usedTimes++),this}remove(t){let e=this.materialCache.get(t);for(let n of e)n.usedTimes--,n.usedTimes===0&&this.shaderCache.delete(n.code);return this.materialCache.delete(t),this}getVertexShaderStage(t){return this._getShaderStage(t.vertexShader)}getFragmentShaderStage(t){return this._getShaderStage(t.fragmentShader)}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(t){let e=this.materialCache,n=e.get(t);return n===void 0&&(n=new Set,e.set(t,n)),n}_getShaderStage(t){let e=this.shaderCache,n=e.get(t);return n===void 0&&(n=new Jl(t),e.set(t,n)),n}},Jl=class{constructor(t){this.id=V0++,this.code=t,this.usedTimes=0}};function W0(s){return s===hi||s===nr||s===ir}function q0(s,t,e,n,i,r){let a=new Ls,o=new $l,l=new Set,c=[],u=new Map,f=n.logarithmicDepthBuffer,d={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distance",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function h(_){return l.add(_),_===0?"uv":`uv${_}`}function g(_,S,C,R,I,D){let B=R.fog,P=I.geometry,k=_.isMeshStandardMaterial||_.isMeshLambertMaterial||_.isMeshPhongMaterial?R.environment:null,q=_.isMeshStandardMaterial||_.isMeshLambertMaterial&&!_.envMap||_.isMeshPhongMaterial&&!_.envMap,O=t.get(_.envMap||k,q),j=d[_.type],H=n.precision;_.precision!==null&&(H=n.getMaxPrecision(_.precision),H!==_.precision&&Nt("WebGLProgram.getParameters:",_.precision,"not supported, using",H,"instead."));let $=P.morphAttributes.position||P.morphAttributes.normal||P.morphAttributes.color,tt=$!==void 0?$.length:0,mt=0;P.morphAttributes.position!==void 0&&(mt=1),P.morphAttributes.normal!==void 0&&(mt=2),P.morphAttributes.color!==void 0&&(mt=3);let wt,Q,ct,yt;if(j){let gt=Nn[j];wt=gt.vertexShader,Q=gt.fragmentShader}else{wt=_.vertexShader,Q=_.fragmentShader;let gt=o.getVertexShaderStage(_),le=o.getFragmentShaderStage(_);o.update(_,gt,le),ct=gt.id,yt=le.id}let At=s.getRenderTarget(),lt=s.state.buffers.depth.getReversed(),Rt=I.isInstancedMesh===!0,te=I.isBatchedMesh===!0,Ct=!!_.map,$t=!!_.matcap,Jt=!!O,kt=Jt&&O.isPMREMTexture===!0,It=!!_.aoMap,Qt=!!_.lightMap,ie=!!_.bumpMap&&_.wireframe===!1,qt=!!_.normalMap,Se=!!_.displacementMap,ue=!!_.emissiveMap,Be=!!_.metalnessMap,Ve=!!_.roughnessMap,$e=_.anisotropy>0,F=_.clearcoat>0,tn=_.diffuseRoughness>0,de=_.dispersion>0,oe=_.retroreflectivity>0,ut=_.iridescence>0,_e=_.sheen>0,Lt=_.transmission>0,Ut=$e&&!!_.anisotropyMap,A=F&&!!_.clearcoatMap,b=F&&!!_.clearcoatNormalMap,z=F&&!!_.clearcoatRoughnessMap,st=tn&&!!_.diffuseRoughnessMap,W=ut&&!!_.iridescenceMap,nt=ut&&!!_.iridescenceThicknessMap,it=_e&&!!_.sheenColorMap,K=_e&&!!_.sheenRoughnessMap,J=!!_.specularMap,ot=!!_.specularColorMap,L=!!_.specularIntensityMap,Z=Lt&&!!_.transmissionMap,Y=Lt&&!!_.thicknessMap,at=!!_.gradientMap,et=!!_.alphaMap,ht=_.alphaTest>0,Tt=!!_.alphaHash,Gt=!!_.extensions,rt=Ln;_.toneMapped&&(At===null||At.isXRRenderTarget===!0)&&(rt=s.toneMapping);let Pt=kt?O.isCompressedCubeTexture?O.image[0].mipmaps:O.mipmaps:null,Ht={shaderID:j,shaderType:_.type,shaderName:_.name,vertexShader:wt,fragmentShader:Q,defines:_.defines,customVertexShaderID:ct,customFragmentShaderID:yt,isRawShaderMaterial:_.isRawShaderMaterial===!0,glslVersion:_.glslVersion,precision:H,batching:te,batchingColor:te&&I._colorsTexture!==null,instancing:Rt,instancingColor:Rt&&I.instanceColor!==null,instancingMorph:Rt&&I.morphTexture!==null,outputColorSpace:At===null?s.outputColorSpace:At.isXRRenderTarget===!0?At.texture.colorSpace:Kt.workingColorSpace,alphaToCoverage:!!_.alphaToCoverage,map:Ct,matcap:$t,envMap:Jt,envMapMode:Jt&&O.mapping,envMapPMREM:kt,envMapMaxLod:kt?Pt.length-1:null,envMapSize:kt?Pt[0].width:null,aoMap:It,lightMap:Qt,bumpMap:ie,normalMap:qt,displacementMap:Se,emissiveMap:ue,normalMapObjectSpace:qt&&_.normalMapType===_h,normalMapTangentSpace:qt&&_.normalMapType===io,packedNormalMap:qt&&_.normalMapType===io&&W0(_.normalMap.format),metalnessMap:Be,roughnessMap:Ve,anisotropy:$e,anisotropyMap:Ut,clearcoat:F,clearcoatMap:A,clearcoatNormalMap:b,clearcoatRoughnessMap:z,diffuseRoughness:tn,diffuseRoughnessMap:st,dispersion:de,retroreflection:oe,iridescence:ut,iridescenceMap:W,iridescenceThicknessMap:nt,sheen:_e,sheenColorMap:it,sheenRoughnessMap:K,specularMap:J,specularColorMap:ot,specularIntensityMap:L,transmission:Lt,transmissionMap:Z,thicknessMap:Y,gradientMap:at,opaque:_.transparent===!1&&_.blending===cs&&_.alphaToCoverage===!1,alphaMap:et,alphaTest:ht,alphaHash:Tt,combine:_.combine,mapUv:Ct&&h(_.map.channel),aoMapUv:It&&h(_.aoMap.channel),lightMapUv:Qt&&h(_.lightMap.channel),bumpMapUv:ie&&h(_.bumpMap.channel),normalMapUv:qt&&h(_.normalMap.channel),displacementMapUv:Se&&h(_.displacementMap.channel),emissiveMapUv:ue&&h(_.emissiveMap.channel),metalnessMapUv:Be&&h(_.metalnessMap.channel),roughnessMapUv:Ve&&h(_.roughnessMap.channel),anisotropyMapUv:Ut&&h(_.anisotropyMap.channel),clearcoatMapUv:A&&h(_.clearcoatMap.channel),clearcoatNormalMapUv:b&&h(_.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:z&&h(_.clearcoatRoughnessMap.channel),diffuseRoughnessMapUv:st&&h(_.diffuseRoughnessMap.channel),iridescenceMapUv:W&&h(_.iridescenceMap.channel),iridescenceThicknessMapUv:nt&&h(_.iridescenceThicknessMap.channel),sheenColorMapUv:it&&h(_.sheenColorMap.channel),sheenRoughnessMapUv:K&&h(_.sheenRoughnessMap.channel),specularMapUv:J&&h(_.specularMap.channel),specularColorMapUv:ot&&h(_.specularColorMap.channel),specularIntensityMapUv:L&&h(_.specularIntensityMap.channel),transmissionMapUv:Z&&h(_.transmissionMap.channel),thicknessMapUv:Y&&h(_.thicknessMap.channel),alphaMapUv:et&&h(_.alphaMap.channel),vertexTangents:!!P.attributes.tangent&&(qt||$e),vertexNormals:!!P.attributes.normal,vertexColors:_.vertexColors,vertexAlphas:_.vertexColors===!0&&!!P.attributes.color&&P.attributes.color.itemSize===4,pointsUvs:I.isPoints===!0&&!!P.attributes.uv&&(Ct||et),fog:!!B,useFog:_.fog===!0,fogExp2:!!B&&B.isFogExp2,flatShading:_.wireframe===!1&&(_.flatShading===!0||P.attributes.normal===void 0&&qt===!1&&(_.isMeshLambertMaterial||_.isMeshPhongMaterial||_.isMeshStandardMaterial||_.isMeshPhysicalMaterial)),sizeAttenuation:_.sizeAttenuation===!0,logarithmicDepthBuffer:f,reversedDepthBuffer:lt,skinning:I.isSkinnedMesh===!0,hasPositionAttribute:P.attributes.position!==void 0,morphTargets:P.morphAttributes.position!==void 0,morphNormals:P.morphAttributes.normal!==void 0,morphColors:P.morphAttributes.color!==void 0,morphTargetsCount:tt,morphTextureStride:mt,numSunLights:S.sun.length,numDirLights:S.directional.length,numPointLights:S.point.length,numSpotLights:S.spot.length,numSpotLightMaps:S.spotLightMap.length,numRectAreaLights:S.rectArea.length,numHemiLights:S.hemi.length,numSunLightShadows:S.sunShadowMap.length,numDirLightShadows:S.directionalShadowMap.length,numPointLightShadows:S.pointShadowMap.length,numSpotLightShadows:S.spotShadowMap.length,numSpotLightShadowsWithMaps:S.numSpotLightShadowsWithMaps,numLightProbes:S.numLightProbes,numLightProbeGrids:D.filter(gt=>gt.texture!==null).length,numClippingPlanes:r.numPlanes,numClipIntersection:r.numIntersection,dithering:_.dithering,shadowMapEnabled:s.shadowMap.enabled&&C.length>0,shadowMapType:s.shadowMap.type,toneMapping:rt,decodeVideoTexture:Ct&&_.map.isVideoTexture===!0&&Kt.getTransfer(_.map.colorSpace)===ae,decodeVideoTextureEmissive:ue&&_.emissiveMap.isVideoTexture===!0&&Kt.getTransfer(_.emissiveMap.colorSpace)===ae,premultipliedAlpha:_.premultipliedAlpha,doubleSided:_.side===cn,flipSided:_.side===He,useDepthPacking:_.depthPacking>=0,depthPacking:_.depthPacking||0,index0AttributeName:_.index0AttributeName,extensionClipCullDistance:Gt&&_.extensions.clipCullDistance===!0&&e.has("WEBGL_clip_cull_distance"),extensionMultiDraw:(Gt&&_.extensions.multiDraw===!0||te)&&e.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:e.has("KHR_parallel_shader_compile"),customProgramCacheKey:_.customProgramCacheKey()};return Ht.vertexUv1s=l.has(1),Ht.vertexUv2s=l.has(2),Ht.vertexUv3s=l.has(3),l.clear(),Ht}function y(_){let S=[];if(_.shaderID?S.push(_.shaderID):(S.push(_.customVertexShaderID),S.push(_.customFragmentShaderID)),_.defines!==void 0)for(let C in _.defines)S.push(C),S.push(_.defines[C]);return _.isRawShaderMaterial===!1&&(p(S,_),m(S,_),S.push(s.outputColorSpace)),S.push(_.customProgramCacheKey),S.join()}function p(_,S){_.push(S.precision),_.push(S.outputColorSpace),_.push(S.envMapMode),_.push(S.envMapPMREM),_.push(S.envMapMaxLod),_.push(S.envMapSize),_.push(S.mapUv),_.push(S.alphaMapUv),_.push(S.lightMapUv),_.push(S.aoMapUv),_.push(S.bumpMapUv),_.push(S.normalMapUv),_.push(S.displacementMapUv),_.push(S.emissiveMapUv),_.push(S.metalnessMapUv),_.push(S.roughnessMapUv),_.push(S.anisotropyMapUv),_.push(S.clearcoatMapUv),_.push(S.clearcoatNormalMapUv),_.push(S.clearcoatRoughnessMapUv),_.push(S.diffuseRoughnessMapUv),_.push(S.iridescenceMapUv),_.push(S.iridescenceThicknessMapUv),_.push(S.sheenColorMapUv),_.push(S.sheenRoughnessMapUv),_.push(S.specularMapUv),_.push(S.specularColorMapUv),_.push(S.specularIntensityMapUv),_.push(S.transmissionMapUv),_.push(S.thicknessMapUv),_.push(S.combine),_.push(S.fogExp2),_.push(S.sizeAttenuation),_.push(S.morphTargetsCount),_.push(S.numSunLights),_.push(S.numDirLights),_.push(S.numPointLights),_.push(S.numSpotLights),_.push(S.numSpotLightMaps),_.push(S.numHemiLights),_.push(S.numRectAreaLights),_.push(S.numSunLightShadows),_.push(S.numDirLightShadows),_.push(S.numPointLightShadows),_.push(S.numSpotLightShadows),_.push(S.numSpotLightShadowsWithMaps),_.push(S.numLightProbes),_.push(S.numLightProbeGrids),_.push(S.shadowMapType),_.push(S.toneMapping),_.push(S.numClippingPlanes),_.push(S.numClipIntersection),_.push(S.depthPacking)}function m(_,S){a.disableAll(),S.instancing&&a.enable(0),S.instancingColor&&a.enable(1),S.instancingMorph&&a.enable(2),S.matcap&&a.enable(3),S.envMap&&a.enable(4),S.normalMapObjectSpace&&a.enable(5),S.normalMapTangentSpace&&a.enable(6),S.clearcoat&&a.enable(7),S.iridescence&&a.enable(8),S.alphaTest&&a.enable(9),S.vertexColors&&a.enable(10),S.vertexAlphas&&a.enable(11),S.vertexUv1s&&a.enable(12),S.vertexUv2s&&a.enable(13),S.vertexUv3s&&a.enable(14),S.vertexTangents&&a.enable(15),S.anisotropy&&a.enable(16),S.alphaHash&&a.enable(17),S.batching&&a.enable(18),S.dispersion&&a.enable(19),S.retroreflection&&a.enable(24),S.diffuseRoughness&&a.enable(25),S.batchingColor&&a.enable(20),S.gradientMap&&a.enable(21),S.packedNormalMap&&a.enable(22),S.vertexNormals&&a.enable(23),_.push(a.mask),a.disableAll(),S.fog&&a.enable(0),S.useFog&&a.enable(1),S.flatShading&&a.enable(2),S.logarithmicDepthBuffer&&a.enable(3),S.reversedDepthBuffer&&a.enable(4),S.skinning&&a.enable(5),S.morphTargets&&a.enable(6),S.morphNormals&&a.enable(7),S.morphColors&&a.enable(8),S.premultipliedAlpha&&a.enable(9),S.shadowMapEnabled&&a.enable(10),S.doubleSided&&a.enable(11),S.flipSided&&a.enable(12),S.useDepthPacking&&a.enable(13),S.dithering&&a.enable(14),S.transmission&&a.enable(15),S.sheen&&a.enable(16),S.opaque&&a.enable(17),S.pointsUvs&&a.enable(18),S.decodeVideoTexture&&a.enable(19),S.decodeVideoTextureEmissive&&a.enable(20),S.alphaToCoverage&&a.enable(21),S.numLightProbeGrids>0&&a.enable(22),S.hasPositionAttribute&&a.enable(23),_.push(a.mask)}function x(_){let S=d[_.type],C;if(S){let R=Nn[S];C=ro.clone(R.uniforms)}else C=_.uniforms;return C}function M(_,S){let C=u.get(S);return C!==void 0?++C.usedTimes:(C=new H0(s,S,_,i),c.push(C),u.set(S,C)),C}function v(_){if(--_.usedTimes===0){let S=c.indexOf(_);c[S]=c[c.length-1],c.pop(),u.delete(_.cacheKey),_.destroy()}}function T(_){o.remove(_)}function w(){o.dispose()}return{getParameters:g,getProgramCacheKey:y,getUniforms:x,acquireProgram:M,releaseProgram:v,releaseShaderCache:T,programs:c,dispose:w}}function X0(){let s=new WeakMap;function t(a){return s.has(a)}function e(a){let o=s.get(a);return o===void 0&&(o={},s.set(a,o)),o}function n(a){s.delete(a)}function i(a,o,l){s.get(a)[o]=l}function r(){s=new WeakMap}return{has:t,get:e,remove:n,update:i,dispose:r}}function Y0(s,t){return s.groupOrder!==t.groupOrder?s.groupOrder-t.groupOrder:s.renderOrder!==t.renderOrder?s.renderOrder-t.renderOrder:s.material.id!==t.material.id?s.material.id-t.material.id:s.materialVariant!==t.materialVariant?s.materialVariant-t.materialVariant:s.z!==t.z?s.z-t.z:s.id-t.id}function Jh(s,t){return s.groupOrder!==t.groupOrder?s.groupOrder-t.groupOrder:s.renderOrder!==t.renderOrder?s.renderOrder-t.renderOrder:s.z!==t.z?t.z-s.z:s.id-t.id}function Qh(){let s=[],t=0,e=[],n=[],i=[];function r(){t=0,e.length=0,n.length=0,i.length=0}function a(d){let h=0;return d.isInstancedMesh&&(h+=2),d.isSkinnedMesh&&(h+=1),h}function o(d,h,g,y,p,m){let x=s[t];return x===void 0?(x={id:d.id,object:d,geometry:h,material:g,materialVariant:a(d),groupOrder:y,renderOrder:d.renderOrder,z:p,group:m},s[t]=x):(x.id=d.id,x.object=d,x.geometry=h,x.material=g,x.materialVariant=a(d),x.groupOrder=y,x.renderOrder=d.renderOrder,x.z=p,x.group=m),t++,x}function l(d,h,g,y,p,m,x){x.reversedDepth===!0&&(p=-p);let M=o(d,h,g,y,p,m);g.transmission>0?n.push(M):g.transparent===!0?i.push(M):e.push(M)}function c(d,h,g,y,p,m){let x=o(d,h,g,y,p,m);g.transmission>0?n.unshift(x):g.transparent===!0?i.unshift(x):e.unshift(x)}function u(d,h){e.length>1&&e.sort(d||Y0),n.length>1&&n.sort(h||Jh),i.length>1&&i.sort(h||Jh)}function f(){for(let d=t,h=s.length;d<h;d++){let g=s[d];if(g.id===null)break;g.id=null,g.object=null,g.geometry=null,g.material=null,g.group=null}}return{opaque:e,transmissive:n,transparent:i,init:r,push:l,unshift:c,finish:f,sort:u}}function K0(){let s=new WeakMap;function t(n,i){let r=s.get(n),a;return r===void 0?(a=new Qh,s.set(n,[a])):i>=r.length?(a=new Qh,r.push(a)):a=r[i],a}function e(){s=new WeakMap}return{get:t,dispose:e}}function Z0(){let s={};return{get:function(t){if(s[t.id]!==void 0)return s[t.id];let e;switch(t.type){case"SunLight":case"DirectionalLight":e={direction:new U,color:new vt};break;case"SpotLight":e={position:new U,direction:new U,color:new vt,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":e={position:new U,color:new vt,distance:0,decay:0};break;case"HemisphereLight":e={direction:new U,skyColor:new vt,groundColor:new vt};break;case"RectAreaLight":e={color:new vt,position:new U,halfWidth:new U,halfHeight:new U};break}return s[t.id]=e,e}}}function $0(){let s={};return{get:function(t){if(s[t.id]!==void 0)return s[t.id];let e;switch(t.type){case"SunLight":case"DirectionalLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Vt};break;case"SpotLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Vt};break;case"PointLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Vt,shadowCameraNear:1,shadowCameraFar:1e3};break}return s[t.id]=e,e}}}var J0=0;function Q0(s,t){return(t.castShadow?2:0)-(s.castShadow?2:0)+(t.map?1:0)-(s.map?1:0)}function j0(s){let t=new Z0,e=$0(),n={version:0,hash:{sunLength:-1,directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numSunShadows:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],sun:[],sunShadow:[],sunShadowMap:[],sunShadowMatrix:[],sunShadowCascade:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let c=0;c<9;c++)n.probe.push(new U);let i=new U,r=new ne,a=new ne;function o(c){let u=0,f=0,d=0;for(let D=0;D<9;D++)n.probe[D].set(0,0,0);let h=0,g=0,y=0,p=0,m=0,x=0,M=0,v=0,T=0,w=0,_=0,S=0,C=0,R=0;c.sort(Q0);for(let D=0,B=c.length;D<B;D++){let P=c[D],k=P.color,q=P.intensity,O=P.distance,j=null;if(P.shadow&&P.shadow.map&&(P.shadow.map.texture.format===hi?j=P.shadow.map.texture:j=P.shadow.map.depthTexture||P.shadow.map.texture),P.isAmbientLight)u+=k.r*q,f+=k.g*q,d+=k.b*q;else if(P.isLightProbe){for(let H=0;H<9;H++)n.probe[H].addScaledVector(P.sh.coefficients[H],q);R++}else if(P.isSunLight){let H=t.get(P);if(H.color.copy(P.color).multiplyScalar(P.intensity),P.castShadow){let $=P.shadow,tt=e.get(P);tt.shadowIntensity=$.intensity,tt.shadowBias=$.bias,tt.shadowNormalBias=$.normalBias,tt.shadowRadius=$.radius,tt.shadowMapSize.copy($.mapSize).multiply($.getFrameExtents()),n.sunShadow[g]=tt,n.sunShadowMap[g]=j;let mt=$.getViewportCount();for(let wt=0;wt<mt;wt++)n.sunShadowMatrix[y+wt]=$.getMatrix(wt),n.sunShadowCascade[y+wt]=$._cascadeData[wt];y+=mt,g++}n.sun[h]=H,h++}else if(P.isDirectionalLight){let H=t.get(P);if(H.color.copy(P.color).multiplyScalar(P.intensity),P.castShadow){let $=P.shadow,tt=e.get(P);tt.shadowIntensity=$.intensity,tt.shadowBias=$.bias,tt.shadowNormalBias=$.normalBias,tt.shadowRadius=$.radius,tt.shadowMapSize=$.mapSize,n.directionalShadow[p]=tt,n.directionalShadowMap[p]=j,n.directionalShadowMatrix[p]=P.shadow.matrix,T++}n.directional[p]=H,p++}else if(P.isSpotLight){let H=t.get(P);H.position.setFromMatrixPosition(P.matrixWorld),H.color.copy(k).multiplyScalar(q),H.distance=O,H.coneCos=Math.cos(P.angle),H.penumbraCos=Math.cos(P.angle*(1-P.penumbra)),H.decay=P.decay,n.spot[x]=H;let $=P.shadow;if(P.map&&(n.spotLightMap[S]=P.map,S++,$.updateMatrices(P),P.castShadow&&C++),n.spotLightMatrix[x]=$.matrix,P.castShadow){let tt=e.get(P);tt.shadowIntensity=$.intensity,tt.shadowBias=$.bias,tt.shadowNormalBias=$.normalBias,tt.shadowRadius=$.radius,tt.shadowMapSize=$.mapSize,n.spotShadow[x]=tt,n.spotShadowMap[x]=j,_++}x++}else if(P.isRectAreaLight){let H=t.get(P);H.color.copy(k).multiplyScalar(q),H.halfWidth.set(P.width*.5,0,0),H.halfHeight.set(0,P.height*.5,0),n.rectArea[M]=H,M++}else if(P.isPointLight){let H=t.get(P);if(H.color.copy(P.color).multiplyScalar(P.intensity),H.distance=P.distance,H.decay=P.decay,P.castShadow){let $=P.shadow,tt=e.get(P);tt.shadowIntensity=$.intensity,tt.shadowBias=$.bias,tt.shadowNormalBias=$.normalBias,tt.shadowRadius=$.radius,tt.shadowMapSize=$.mapSize,tt.shadowCameraNear=$.camera.near,tt.shadowCameraFar=$.camera.far,n.pointShadow[m]=tt,n.pointShadowMap[m]=j,n.pointShadowMatrix[m]=P.shadow.matrix,w++}n.point[m]=H,m++}else if(P.isHemisphereLight){let H=t.get(P);H.skyColor.copy(P.color).multiplyScalar(q),H.groundColor.copy(P.groundColor).multiplyScalar(q),n.hemi[v]=H,v++}}M>0&&(s.has("OES_texture_float_linear")===!0?(n.rectAreaLTC1=xt.LTC_FLOAT_1,n.rectAreaLTC2=xt.LTC_FLOAT_2):(n.rectAreaLTC1=xt.LTC_HALF_1,n.rectAreaLTC2=xt.LTC_HALF_2)),n.ambient[0]=u,n.ambient[1]=f,n.ambient[2]=d;let I=n.hash;(I.sunLength!==h||I.directionalLength!==p||I.pointLength!==m||I.spotLength!==x||I.rectAreaLength!==M||I.hemiLength!==v||I.numSunShadows!==g||I.numDirectionalShadows!==T||I.numPointShadows!==w||I.numSpotShadows!==_||I.numSpotMaps!==S||I.numLightProbes!==R)&&(n.sun.length=h,n.directional.length=p,n.spot.length=x,n.rectArea.length=M,n.point.length=m,n.hemi.length=v,n.sunShadow.length=g,n.sunShadowMap.length=g,n.sunShadowMatrix.length=y,n.sunShadowCascade.length=y,n.directionalShadow.length=T,n.directionalShadowMap.length=T,n.directionalShadowMatrix.length=T,n.pointShadow.length=w,n.pointShadowMap.length=w,n.pointShadowMatrix.length=w,n.spotShadow.length=_,n.spotShadowMap.length=_,n.spotLightMatrix.length=_+S-C,n.spotLightMap.length=S,n.numSpotLightShadowsWithMaps=C,n.numLightProbes=R,I.sunLength=h,I.directionalLength=p,I.pointLength=m,I.spotLength=x,I.rectAreaLength=M,I.hemiLength=v,I.numSunShadows=g,I.numDirectionalShadows=T,I.numPointShadows=w,I.numSpotShadows=_,I.numSpotMaps=S,I.numLightProbes=R,n.version=J0++)}function l(c,u){let f=0,d=0,h=0,g=0,y=0,p=0,m=u.matrixWorldInverse;for(let x=0,M=c.length;x<M;x++){let v=c[x];if(v.isSunLight){let T=n.sun[f];T.direction.setFromMatrixPosition(v.matrixWorld),T.direction.transformDirection(m),f++}else if(v.isDirectionalLight){let T=n.directional[d];T.direction.setFromMatrixPosition(v.matrixWorld),i.setFromMatrixPosition(v.target.matrixWorld),T.direction.sub(i),T.direction.transformDirection(m),d++}else if(v.isSpotLight){let T=n.spot[g];T.position.setFromMatrixPosition(v.matrixWorld),T.position.applyMatrix4(m),T.direction.setFromMatrixPosition(v.matrixWorld),i.setFromMatrixPosition(v.target.matrixWorld),T.direction.sub(i),T.direction.transformDirection(m),g++}else if(v.isRectAreaLight){let T=n.rectArea[y];T.position.setFromMatrixPosition(v.matrixWorld),T.position.applyMatrix4(m),a.identity(),r.copy(v.matrixWorld),r.premultiply(m),a.extractRotation(r),T.halfWidth.set(v.width*.5,0,0),T.halfHeight.set(0,v.height*.5,0),T.halfWidth.applyMatrix4(a),T.halfHeight.applyMatrix4(a),y++}else if(v.isPointLight){let T=n.point[h];T.position.setFromMatrixPosition(v.matrixWorld),T.position.applyMatrix4(m),h++}else if(v.isHemisphereLight){let T=n.hemi[p];T.direction.setFromMatrixPosition(v.matrixWorld),T.direction.transformDirection(m),p++}}}return{setup:o,setupView:l,state:n}}function jh(s){let t=new j0(s),e=[],n=[],i=[];function r(f){u.camera=f,e.length=0,n.length=0,i.length=0}function a(f){f.isLightProbeGrid?i.push(f):e.push(f)}function o(f){n.push(f)}function l(){t.setup(e),i.sort((f,d)=>f.priority-d.priority||f.id-d.id)}function c(f){t.setupView(e,f)}let u={lightsArray:e,shadowsArray:n,lightProbeGridArray:i,camera:null,lights:t,transmissionRenderTarget:{},textureUnits:0};return{init:r,state:u,setupLights:l,setupLightsView:c,pushLight:a,pushShadow:o}}function tg(s){let t=new WeakMap;function e(i,r=0){let a=t.get(i),o;return a===void 0?(o=new jh(s),t.set(i,[o])):r>=a.length?(o=new jh(s),a.push(o)):o=a[r],o}function n(){t=new WeakMap}return{get:e,dispose:n}}var eg=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,ng=`uniform sampler2D shadow_pass;
uniform vec2 resolution;
uniform float radius;
void main() {
	const float samples = float( VSM_SAMPLES );
	float mean = 0.0;
	float squared_mean = 0.0;
	float uvStride = samples <= 1.0 ? 0.0 : 2.0 / ( samples - 1.0 );
	float uvStart = samples <= 1.0 ? 0.0 : - 1.0;
	for ( float i = 0.0; i < samples; i ++ ) {
		float uvOffset = uvStart + i * uvStride;
		#ifdef HORIZONTAL_PASS
			vec2 distribution = texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( uvOffset, 0.0 ) * radius ) / resolution ).rg;
			mean += distribution.x;
			squared_mean += distribution.y * distribution.y + distribution.x * distribution.x;
		#else
			float depth = texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( 0.0, uvOffset ) * radius ) / resolution ).r;
			mean += depth;
			squared_mean += depth * depth;
		#endif
	}
	mean = mean / samples;
	squared_mean = squared_mean / samples;
	float std_dev = sqrt( max( 0.0, squared_mean - mean * mean ) );
	gl_FragColor = vec4( mean, std_dev, 0.0, 1.0 );
}`,ig=[new U(1,0,0),new U(-1,0,0),new U(0,1,0),new U(0,-1,0),new U(0,0,1),new U(0,0,-1)],sg=[new U(0,-1,0),new U(0,-1,0),new U(0,0,1),new U(0,0,-1),new U(0,-1,0),new U(0,-1,0)],tu=new ne,rr=new U,ql=new U;function rg(s,t,e){let n=new ri,i=new Vt,r=new Vt,a=new ge,o=new ia,l=new sa,c={},u=e.maxTextureSize,f={[ci]:He,[He]:ci,[cn]:cn},d=new pn({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new Vt},radius:{value:4}},vertexShader:eg,fragmentShader:ng}),h=d.clone();h.defines.HORIZONTAL_PASS=1;let g=new xe;g.setAttribute("position",new re(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));let y=new Ft(g,d),p=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=Ai;let m=this.type;this.render=function(w,_,S){if(p.enabled===!1||p.autoUpdate===!1&&p.needsUpdate===!1||w.length===0)return;this.type===Zc&&(Nt("WebGLShadowMap: PCFSoftShadowMap has been removed. Using PCFShadowMap instead."),this.type=Ai);let C=s.getRenderTarget(),R=s.getActiveCubeFace(),I=s.getActiveMipmapLevel(),D=s.state;D.setBlending(Ri),D.buffers.depth.getReversed()===!0?D.buffers.color.setClear(0,0,0,0):D.buffers.color.setClear(1,1,1,1),D.buffers.depth.setTest(!0),D.setScissorTest(!1);let B=m!==this.type;B&&_.traverse(function(P){P.material&&(Array.isArray(P.material)?P.material.forEach(k=>k.needsUpdate=!0):P.material.needsUpdate=!0)});for(let P=0,k=w.length;P<k;P++){let q=w[P],O=q.shadow;if(O===void 0){Nt("WebGLShadowMap:",q,"has no shadow.");continue}if(O.autoUpdate===!1&&O.needsUpdate===!1)continue;i.copy(O.mapSize);let j=O.getFrameExtents();i.multiply(j),r.copy(O.mapSize),(i.x>u||i.y>u)&&(i.x>u&&(r.x=Math.floor(u/j.x),i.x=r.x*j.x,O.mapSize.x=r.x),i.y>u&&(r.y=Math.floor(u/j.y),i.y=r.y*j.y,O.mapSize.y=r.y));let H=s.state.buffers.depth.getReversed();if(O.camera._reversedDepth=H,O.map===null||B===!0){if(O.map!==null&&(O.map.depthTexture!==null&&(O.map.depthTexture.dispose(),O.map.depthTexture=null),O.map.dispose()),this.type===ls){if(q.isPointLight){Nt("WebGLShadowMap: VSM shadow maps are not supported for PointLights. Use PCF or BasicShadowMap instead.");continue}O.map=new on(i.x,i.y,{format:hi,type:bn,minFilter:Qe,magFilter:Qe,generateMipmaps:!1}),O.map.texture.name=q.name+".shadowMap",O.map.depthTexture=new Yn(i.x,i.y,mn),O.map.depthTexture.name=q.name+".shadowMapDepth",O.map.depthTexture.format=Hn,O.map.depthTexture.compareFunction=null,O.map.depthTexture.minFilter=Fe,O.map.depthTexture.magFilter=Fe}else q.isPointLight?(O.map=new or(i.x),O.map.depthTexture=new zs(i.x,Sn)):(O.map=new on(i.x,i.y),O.map.depthTexture=new Yn(i.x,i.y,Sn)),O.map.depthTexture.name=q.name+".shadowMap",O.map.depthTexture.format=Hn,this.type===Ai?(O.map.depthTexture.compareFunction=H?Pl:Cl,O.map.depthTexture.minFilter=Qe,O.map.depthTexture.magFilter=Qe):(O.map.depthTexture.compareFunction=null,O.map.depthTexture.minFilter=Fe,O.map.depthTexture.magFilter=Fe);O.camera.updateProjectionMatrix()}O.map.isWebGLCubeRenderTarget!==!0&&(O.map.width!==i.x||O.map.height!==i.y)&&O.map.setSize(i.x,i.y);let $=O.map.isWebGLCubeRenderTarget?6:O.getViewportCount();q.isPointLight!==!0&&O.updateMatrices(q,S);let tt=(O.camera.layers.mask&4294967294)!==0?O.camera.layers:S.layers;for(let mt=0;mt<$;mt++){let wt=O.getCamera(mt);if(q.isPointLight){let Q=O.camera,ct=O.matrix,yt=q.distance||Q.far;yt!==Q.far&&(Q.far=yt,Q.updateProjectionMatrix()),rr.setFromMatrixPosition(q.matrixWorld),Q.position.copy(rr),ql.copy(Q.position),ql.add(ig[mt]),Q.up.copy(sg[mt]),Q.lookAt(ql),Q.updateMatrixWorld(),ct.makeTranslation(-rr.x,-rr.y,-rr.z),tu.multiplyMatrices(Q.projectionMatrix,Q.matrixWorldInverse),O._frustum.setFromProjectionMatrix(tu,Q.coordinateSystem,Q.reversedDepth)}if(O.map.isWebGLCubeRenderTarget)s.setRenderTarget(O.map,mt),s.clear();else{mt===0&&(s.setRenderTarget(O.map),s.clear());let Q=O.getViewport(mt);a.set(r.x*Q.x,r.y*Q.y,r.x*Q.z,r.y*Q.w),D.viewport(a)}n=O.getFrustum(mt),v(_,S,wt,q,tt,this.type)}O.isPointLightShadow!==!0&&this.type===ls&&x(O,S),O.needsUpdate=!1}m=this.type,p.needsUpdate=!1,s.setRenderTarget(C,R,I)};function x(w,_){let S=t.update(y);d.defines.VSM_SAMPLES!==w.blurSamples&&(d.defines.VSM_SAMPLES=w.blurSamples,h.defines.VSM_SAMPLES=w.blurSamples,d.needsUpdate=!0,h.needsUpdate=!0),w.mapPass===null?w.mapPass=new on(i.x,i.y,{format:hi,type:bn}):(w.mapPass.width!==w.map.width||w.mapPass.height!==w.map.height)&&w.mapPass.setSize(w.map.width,w.map.height),d.uniforms.shadow_pass.value=w.map.depthTexture,d.uniforms.resolution.value.set(w.map.width,w.map.height),d.uniforms.radius.value=w.radius,s.setRenderTarget(w.mapPass),s.clear(),s.renderBufferDirect(_,null,S,d,y,null),h.uniforms.shadow_pass.value=w.mapPass.texture,h.uniforms.resolution.value.set(w.map.width,w.map.height),h.uniforms.radius.value=w.radius,s.setRenderTarget(w.map),s.clear(),s.renderBufferDirect(_,null,S,h,y,null)}function M(w,_,S,C){let R=null,I=S.isPointLight===!0?w.customDistanceMaterial:w.customDepthMaterial;if(I!==void 0)R=I;else if(R=S.isPointLight===!0?l:o,s.localClippingEnabled&&_.clipShadows===!0&&Array.isArray(_.clippingPlanes)&&_.clippingPlanes.length!==0||_.displacementMap&&_.displacementScale!==0||_.alphaMap&&_.alphaTest>0||_.map&&_.alphaTest>0||_.alphaToCoverage===!0){let D=R.uuid,B=_.uuid,P=c[D];P===void 0&&(P={},c[D]=P);let k=P[B];k===void 0&&(k=R.clone(),P[B]=k,_.addEventListener("dispose",T)),R=k}if(R.visible=_.visible,R.wireframe=_.wireframe,C===ls?R.side=_.shadowSide!==null?_.shadowSide:_.side:R.side=_.shadowSide!==null?_.shadowSide:f[_.side],R.alphaMap=_.alphaMap,R.alphaTest=_.alphaToCoverage===!0?.5:_.alphaTest,R.map=_.map,R.clipShadows=_.clipShadows,R.clippingPlanes=_.clippingPlanes,R.clipIntersection=_.clipIntersection,R.displacementMap=_.displacementMap,R.displacementScale=_.displacementScale,R.displacementBias=_.displacementBias,R.wireframeLinewidth=_.wireframeLinewidth,R.linewidth=_.linewidth,S.isPointLight===!0&&R.isMeshDistanceMaterial===!0){let D=s.properties.get(R);D.light=S}return R}function v(w,_,S,C,R,I){if(w.visible===!1)return;if(w.layers.test(R)&&(w.isMesh||w.isLine||w.isPoints)&&(w.castShadow||w.receiveShadow&&I===ls)&&(!w.frustumCulled||w.intersectsFrustum(n))){w.modelViewMatrix.multiplyMatrices(S.matrixWorldInverse,w.matrixWorld);let P=t.update(w),k=w.material;if(Array.isArray(k)){let q=P.groups;for(let O=0,j=q.length;O<j;O++){let H=q[O],$=k[H.materialIndex];if($&&$.visible){let tt=M(w,$,C,I);w.onBeforeShadow(s,w,_,S,P,tt,H),s.renderBufferDirect(S,null,P,tt,w,H),w.onAfterShadow(s,w,_,S,P,tt,H)}}}else if(k.visible){let q=M(w,k,C,I);w.onBeforeShadow(s,w,_,S,P,q,null),s.renderBufferDirect(S,null,P,q,w,null),w.onAfterShadow(s,w,_,S,P,q,null)}}let B=w.children;for(let P=0,k=B.length;P<k;P++)v(B[P],_,S,C,R,I)}function T(w){w.target.removeEventListener("dispose",T);for(let S in c){let C=c[S],R=w.target.uuid;R in C&&(C[R].dispose(),delete C[R])}}}function ag(s,t){function e(){let L=!1,Z=new ge,Y=null,at=new ge(0,0,0,0);return{setMask:function(et){Y!==et&&!L&&(s.colorMask(et,et,et,et),Y=et)},setLocked:function(et){L=et},setClear:function(et,ht,Tt,Gt,rt){rt===!0&&(et*=Gt,ht*=Gt,Tt*=Gt),Z.set(et,ht,Tt,Gt),at.equals(Z)===!1&&(s.clearColor(et,ht,Tt,Gt),at.copy(Z))},reset:function(){L=!1,Y=null,at.set(-1,0,0,0)}}}function n(){let L=!1,Z=!1,Y=null,at=null,et=null;return{setReversed:function(ht){if(Z!==ht){let Tt=t.get("EXT_clip_control");ht?Tt.clipControlEXT(Tt.LOWER_LEFT_EXT,Tt.ZERO_TO_ONE_EXT):Tt.clipControlEXT(Tt.LOWER_LEFT_EXT,Tt.NEGATIVE_ONE_TO_ONE_EXT),Z=ht;let Gt=et;et=null,this.setClear(Gt)}},getReversed:function(){return Z},setTest:function(ht){ht?lt(s.DEPTH_TEST):Rt(s.DEPTH_TEST)},setMask:function(ht){Y!==ht&&!L&&(s.depthMask(ht),Y=ht)},setFunc:function(ht){if(Z&&(ht=Ch[ht]),at!==ht){switch(ht){case Hr:s.depthFunc(s.NEVER);break;case Vr:s.depthFunc(s.ALWAYS);break;case Wr:s.depthFunc(s.LESS);break;case ts:s.depthFunc(s.LEQUAL);break;case qr:s.depthFunc(s.EQUAL);break;case Xr:s.depthFunc(s.GEQUAL);break;case Yr:s.depthFunc(s.GREATER);break;case Kr:s.depthFunc(s.NOTEQUAL);break;default:s.depthFunc(s.LEQUAL)}at=ht}},setLocked:function(ht){L=ht},setClear:function(ht){et!==ht&&(et=ht,Z&&(ht=1-ht),s.clearDepth(ht))},reset:function(){L=!1,Y=null,at=null,et=null,Z=!1}}}function i(){let L=!1,Z=null,Y=null,at=null,et=null,ht=null,Tt=null,Gt=null,rt=null;return{setTest:function(Pt){L||(Pt?lt(s.STENCIL_TEST):Rt(s.STENCIL_TEST))},setMask:function(Pt){Z!==Pt&&!L&&(s.stencilMask(Pt),Z=Pt)},setFunc:function(Pt,Ht,gt){(Y!==Pt||at!==Ht||et!==gt)&&(s.stencilFunc(Pt,Ht,gt),Y=Pt,at=Ht,et=gt)},setOp:function(Pt,Ht,gt){(ht!==Pt||Tt!==Ht||Gt!==gt)&&(s.stencilOp(Pt,Ht,gt),ht=Pt,Tt=Ht,Gt=gt)},setLocked:function(Pt){L=Pt},setClear:function(Pt){rt!==Pt&&(s.clearStencil(Pt),rt=Pt)},reset:function(){L=!1,Z=null,Y=null,at=null,et=null,ht=null,Tt=null,Gt=null,rt=null}}}let r=new e,a=new n,o=new i,l={},c=new WeakMap,u={},f={},d={},h=new WeakMap,g=[],y=null,p=!1,m=null,x=null,M=null,v=null,T=null,w=null,_=null,S=new vt(0,0,0),C=0,R=!1,I=null,D=null,B=null,P=null,k=null,q=s.getParameter(s.MAX_COMBINED_TEXTURE_IMAGE_UNITS),O=!1,j=0,H=s.getParameter(s.VERSION);H.indexOf("WebGL")!==-1?(j=parseFloat(/^WebGL (\d)/.exec(H)[1]),O=j>=1):H.indexOf("OpenGL ES")!==-1&&(j=parseFloat(/^OpenGL ES (\d)/.exec(H)[1]),O=j>=2);let $=null,tt={},mt=s.getParameter(s.SCISSOR_BOX),wt=s.getParameter(s.VIEWPORT),Q=new ge().fromArray(mt),ct=new ge().fromArray(wt);function yt(L,Z,Y,at){let et=new Uint8Array(4),ht=s.createTexture();s.bindTexture(L,ht),s.texParameteri(L,s.TEXTURE_MIN_FILTER,s.NEAREST),s.texParameteri(L,s.TEXTURE_MAG_FILTER,s.NEAREST);for(let Tt=0;Tt<Y;Tt++)L===s.TEXTURE_3D||L===s.TEXTURE_2D_ARRAY?s.texImage3D(Z,0,s.RGBA,1,1,at,0,s.RGBA,s.UNSIGNED_BYTE,et):s.texImage2D(Z+Tt,0,s.RGBA,1,1,0,s.RGBA,s.UNSIGNED_BYTE,et);return ht}let At={};At[s.TEXTURE_2D]=yt(s.TEXTURE_2D,s.TEXTURE_2D,1),At[s.TEXTURE_CUBE_MAP]=yt(s.TEXTURE_CUBE_MAP,s.TEXTURE_CUBE_MAP_POSITIVE_X,6),At[s.TEXTURE_2D_ARRAY]=yt(s.TEXTURE_2D_ARRAY,s.TEXTURE_2D_ARRAY,1,1),At[s.TEXTURE_3D]=yt(s.TEXTURE_3D,s.TEXTURE_3D,1,1),r.setClear(0,0,0,1),a.setClear(1),o.setClear(0),lt(s.DEPTH_TEST),a.setFunc(ts),ie(!1),qt(hl),lt(s.CULL_FACE),It(Ri);function lt(L){u[L]!==!0&&(s.enable(L),u[L]=!0)}function Rt(L){u[L]!==!1&&(s.disable(L),u[L]=!1)}function te(L,Z){return d[L]!==Z?(s.bindFramebuffer(L,Z),d[L]=Z,L===s.DRAW_FRAMEBUFFER&&(d[s.FRAMEBUFFER]=Z),L===s.FRAMEBUFFER&&(d[s.DRAW_FRAMEBUFFER]=Z),!0):!1}function Ct(L,Z){let Y=g,at=!1;if(L){Y=h.get(Z),Y===void 0&&(Y=[],h.set(Z,Y));let et=L.textures;if(Y.length!==et.length||Y[0]!==s.COLOR_ATTACHMENT0){for(let ht=0,Tt=et.length;ht<Tt;ht++)Y[ht]=s.COLOR_ATTACHMENT0+ht;Y.length=et.length,at=!0}}else Y[0]!==s.BACK&&(Y[0]=s.BACK,at=!0);at&&s.drawBuffers(Y)}function $t(L){return y!==L?(s.useProgram(L),y=L,!0):!1}let Jt={[Pi]:s.FUNC_ADD,[Jc]:s.FUNC_SUBTRACT,[Qc]:s.FUNC_REVERSE_SUBTRACT};Jt[jc]=s.MIN,Jt[th]=s.MAX;let kt={[eh]:s.ZERO,[nh]:s.ONE,[ih]:s.SRC_COLOR,[fl]:s.SRC_ALPHA,[ch]:s.SRC_ALPHA_SATURATE,[oh]:s.DST_COLOR,[rh]:s.DST_ALPHA,[sh]:s.ONE_MINUS_SRC_COLOR,[pl]:s.ONE_MINUS_SRC_ALPHA,[lh]:s.ONE_MINUS_DST_COLOR,[ah]:s.ONE_MINUS_DST_ALPHA,[hh]:s.CONSTANT_COLOR,[uh]:s.ONE_MINUS_CONSTANT_COLOR,[dh]:s.CONSTANT_ALPHA,[fh]:s.ONE_MINUS_CONSTANT_ALPHA};function It(L,Z,Y,at,et,ht,Tt,Gt,rt,Pt){if(L===Ri){p===!0&&(Rt(s.BLEND),p=!1);return}if(p===!1&&(lt(s.BLEND),p=!0),L!==$c){if(L!==m||Pt!==R){if((x!==Pi||T!==Pi)&&(s.blendEquation(s.FUNC_ADD),x=Pi,T=Pi),Pt)switch(L){case cs:s.blendFuncSeparate(s.ONE,s.ONE_MINUS_SRC_ALPHA,s.ONE,s.ONE_MINUS_SRC_ALPHA);break;case Ci:s.blendFunc(s.ONE,s.ONE);break;case ul:s.blendFuncSeparate(s.ZERO,s.ONE_MINUS_SRC_COLOR,s.ZERO,s.ONE);break;case dl:s.blendFuncSeparate(s.DST_COLOR,s.ONE_MINUS_SRC_ALPHA,s.ZERO,s.ONE);break;default:Ot("WebGLState: Invalid blending: ",L);break}else switch(L){case cs:s.blendFuncSeparate(s.SRC_ALPHA,s.ONE_MINUS_SRC_ALPHA,s.ONE,s.ONE_MINUS_SRC_ALPHA);break;case Ci:s.blendFuncSeparate(s.SRC_ALPHA,s.ONE,s.ONE,s.ONE);break;case ul:Ot("WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true");break;case dl:Ot("WebGLState: MultiplyBlending requires material.premultipliedAlpha = true");break;default:Ot("WebGLState: Invalid blending: ",L);break}M=null,v=null,w=null,_=null,S.set(0,0,0),C=0,m=L,R=Pt}return}et=et||Z,ht=ht||Y,Tt=Tt||at,(Z!==x||et!==T)&&(s.blendEquationSeparate(Jt[Z],Jt[et]),x=Z,T=et),(Y!==M||at!==v||ht!==w||Tt!==_)&&(s.blendFuncSeparate(kt[Y],kt[at],kt[ht],kt[Tt]),M=Y,v=at,w=ht,_=Tt),(Gt.equals(S)===!1||rt!==C)&&(s.blendColor(Gt.r,Gt.g,Gt.b,rt),S.copy(Gt),C=rt),m=L,R=!1}function Qt(L,Z){L.side===cn?Rt(s.CULL_FACE):lt(s.CULL_FACE);let Y=L.side===He;Z&&(Y=!Y),ie(Y),L.blending===cs&&L.transparent===!1?It(Ri):It(L.blending,L.blendEquation,L.blendSrc,L.blendDst,L.blendEquationAlpha,L.blendSrcAlpha,L.blendDstAlpha,L.blendColor,L.blendAlpha,L.premultipliedAlpha),a.setFunc(L.depthFunc),a.setTest(L.depthTest),a.setMask(L.depthWrite),r.setMask(L.colorWrite);let at=L.stencilWrite;o.setTest(at),at&&(o.setMask(L.stencilWriteMask),o.setFunc(L.stencilFunc,L.stencilRef,L.stencilFuncMask),o.setOp(L.stencilFail,L.stencilZFail,L.stencilZPass)),ue(L.polygonOffset,L.polygonOffsetFactor,L.polygonOffsetUnits),L.alphaToCoverage===!0?lt(s.SAMPLE_ALPHA_TO_COVERAGE):Rt(s.SAMPLE_ALPHA_TO_COVERAGE)}function ie(L){I!==L&&(L?s.frontFace(s.CW):s.frontFace(s.CCW),I=L)}function qt(L){L!==Yc?(lt(s.CULL_FACE),L!==D&&(L===hl?s.cullFace(s.BACK):L===Kc?s.cullFace(s.FRONT):s.cullFace(s.FRONT_AND_BACK))):Rt(s.CULL_FACE),D=L}function Se(L){L!==B&&(O&&s.lineWidth(L),B=L)}function ue(L,Z,Y){L?(lt(s.POLYGON_OFFSET_FILL),(P!==Z||k!==Y)&&(P=Z,k=Y,a.getReversed()&&(Z=-Z,Y=-Y),s.polygonOffset(Z,Y))):Rt(s.POLYGON_OFFSET_FILL)}function Be(L){L?lt(s.SCISSOR_TEST):Rt(s.SCISSOR_TEST)}function Ve(L){L===void 0&&(L=s.TEXTURE0+q-1),$!==L&&(s.activeTexture(L),$=L)}function $e(L,Z,Y){Y===void 0&&($===null?Y=s.TEXTURE0+q-1:Y=$);let at=tt[Y];at===void 0&&(at={type:void 0,texture:void 0},tt[Y]=at),(at.type!==L||at.texture!==Z)&&($!==Y&&(s.activeTexture(Y),$=Y),s.bindTexture(L,Z||At[L]),at.type=L,at.texture=Z)}function F(){let L=tt[$];L!==void 0&&L.type!==void 0&&(s.bindTexture(L.type,null),L.type=void 0,L.texture=void 0)}function tn(){try{s.compressedTexImage2D(...arguments)}catch(L){Ot("WebGLState:",L)}}function de(){try{s.compressedTexImage3D(...arguments)}catch(L){Ot("WebGLState:",L)}}function oe(){try{s.texSubImage2D(...arguments)}catch(L){Ot("WebGLState:",L)}}function ut(){try{s.texSubImage3D(...arguments)}catch(L){Ot("WebGLState:",L)}}function _e(){try{s.compressedTexSubImage2D(...arguments)}catch(L){Ot("WebGLState:",L)}}function Lt(){try{s.compressedTexSubImage3D(...arguments)}catch(L){Ot("WebGLState:",L)}}function Ut(){try{s.texStorage2D(...arguments)}catch(L){Ot("WebGLState:",L)}}function A(){try{s.texStorage3D(...arguments)}catch(L){Ot("WebGLState:",L)}}function b(){try{s.texImage2D(...arguments)}catch(L){Ot("WebGLState:",L)}}function z(){try{s.texImage3D(...arguments)}catch(L){Ot("WebGLState:",L)}}function st(L){return f[L]!==void 0?f[L]:s.getParameter(L)}function W(L,Z){f[L]!==Z&&(s.pixelStorei(L,Z),f[L]=Z)}function nt(L){Q.equals(L)===!1&&(s.scissor(L.x,L.y,L.z,L.w),Q.copy(L))}function it(L){ct.equals(L)===!1&&(s.viewport(L.x,L.y,L.z,L.w),ct.copy(L))}function K(L,Z){let Y=c.get(Z);Y===void 0&&(Y=new WeakMap,c.set(Z,Y));let at=Y.get(L);at===void 0&&(at=s.getUniformBlockIndex(Z,L.name),s.uniformBlockBinding(Z,at,at),Y.set(L,at))}function J(L,Z,Y){let et=c.get(Z).get(L);l[et]!==Y&&(s.bindBufferBase(s.UNIFORM_BUFFER,et,Y),l[et]=Y)}function ot(){s.disable(s.BLEND),s.disable(s.CULL_FACE),s.disable(s.DEPTH_TEST),s.disable(s.POLYGON_OFFSET_FILL),s.disable(s.SCISSOR_TEST),s.disable(s.STENCIL_TEST),s.disable(s.SAMPLE_ALPHA_TO_COVERAGE),s.blendEquation(s.FUNC_ADD),s.blendFunc(s.ONE,s.ZERO),s.blendFuncSeparate(s.ONE,s.ZERO,s.ONE,s.ZERO),s.blendColor(0,0,0,0),s.colorMask(!0,!0,!0,!0),s.clearColor(0,0,0,0),s.depthMask(!0),s.depthFunc(s.LESS),a.setReversed(!1),s.clearDepth(1),s.stencilMask(4294967295),s.stencilFunc(s.ALWAYS,0,4294967295),s.stencilOp(s.KEEP,s.KEEP,s.KEEP),s.clearStencil(0),s.cullFace(s.BACK),s.frontFace(s.CCW),s.polygonOffset(0,0),s.activeTexture(s.TEXTURE0),s.bindFramebuffer(s.FRAMEBUFFER,null),s.bindFramebuffer(s.DRAW_FRAMEBUFFER,null),s.bindFramebuffer(s.READ_FRAMEBUFFER,null),s.useProgram(null),s.lineWidth(1),s.scissor(0,0,s.canvas.width,s.canvas.height),s.viewport(0,0,s.canvas.width,s.canvas.height),s.pixelStorei(s.PACK_ALIGNMENT,4),s.pixelStorei(s.UNPACK_ALIGNMENT,4),s.pixelStorei(s.UNPACK_FLIP_Y_WEBGL,!1),s.pixelStorei(s.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),s.pixelStorei(s.UNPACK_COLORSPACE_CONVERSION_WEBGL,s.BROWSER_DEFAULT_WEBGL),s.pixelStorei(s.PACK_ROW_LENGTH,0),s.pixelStorei(s.PACK_SKIP_PIXELS,0),s.pixelStorei(s.PACK_SKIP_ROWS,0),s.pixelStorei(s.UNPACK_ROW_LENGTH,0),s.pixelStorei(s.UNPACK_IMAGE_HEIGHT,0),s.pixelStorei(s.UNPACK_SKIP_PIXELS,0),s.pixelStorei(s.UNPACK_SKIP_ROWS,0),s.pixelStorei(s.UNPACK_SKIP_IMAGES,0),u={},f={},$=null,tt={},d={},l={},h=new WeakMap,g=[],y=null,p=!1,m=null,x=null,M=null,v=null,T=null,w=null,_=null,S=new vt(0,0,0),C=0,R=!1,I=null,D=null,B=null,P=null,k=null,Q.set(0,0,s.canvas.width,s.canvas.height),ct.set(0,0,s.canvas.width,s.canvas.height),r.reset(),a.reset(),o.reset()}return{buffers:{color:r,depth:a,stencil:o},enable:lt,disable:Rt,bindFramebuffer:te,drawBuffers:Ct,useProgram:$t,setBlending:It,setMaterial:Qt,setFlipSided:ie,setCullFace:qt,setLineWidth:Se,setPolygonOffset:ue,setScissorTest:Be,activeTexture:Ve,bindTexture:$e,unbindTexture:F,compressedTexImage2D:tn,compressedTexImage3D:de,texImage2D:b,texImage3D:z,pixelStorei:W,getParameter:st,updateUBOMapping:K,uniformBlockBinding:J,texStorage2D:Ut,texStorage3D:A,texSubImage2D:oe,texSubImage3D:ut,compressedTexSubImage2D:_e,compressedTexSubImage3D:Lt,scissor:nt,viewport:it,reset:ot}}function og(s,t,e,n,i,r,a){let o=t.has("WEBGL_multisampled_render_to_texture")?t.get("WEBGL_multisampled_render_to_texture"):null,l=typeof navigator>"u"?!1:/OculusBrowser/g.test(navigator.userAgent),c=new Vt,u=new WeakMap,f=new Set,d,h=new WeakMap,g=new Set,y=new FinalizationRegistry(A=>g.delete(A)),p=!1;try{p=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch{}function m(A,b){return p?new OffscreenCanvas(A,b):Cs("canvas")}function x(A,b,z){let st=1,W=Ut(A);if((W.width>z||W.height>z)&&(st=z/Math.max(W.width,W.height)),st<1)if(typeof HTMLImageElement<"u"&&A instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&A instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&A instanceof ImageBitmap||typeof VideoFrame<"u"&&A instanceof VideoFrame){let nt=Math.floor(st*W.width),it=Math.floor(st*W.height);d===void 0&&(d=m(nt,it));let K=b?m(nt,it):d;return K.width=nt,K.height=it,K.getContext("2d").drawImage(A,0,0,nt,it),Nt("WebGLRenderer: Texture has been resized from ("+W.width+"x"+W.height+") to ("+nt+"x"+it+")."),K}else return"data"in A&&Nt("WebGLRenderer: Image in DataTexture is too big ("+W.width+"x"+W.height+")."),A;return A}function M(A){return A.generateMipmaps}function v(A){s.generateMipmap(A)}function T(A){return A.isWebGLCubeRenderTarget?s.TEXTURE_CUBE_MAP:A.isWebGL3DRenderTarget?s.TEXTURE_3D:A.isWebGLArrayRenderTarget||A.isCompressedArrayTexture?s.TEXTURE_2D_ARRAY:s.TEXTURE_2D}function w(A,b,z,st,W,nt=!1){if(A!==null){if(s[A]!==void 0)return s[A];Nt("WebGLRenderer: Attempt to use non-existing WebGL internal format '"+A+"'")}let it;st&&(it=t.get("EXT_texture_norm16"),it||Nt("WebGLRenderer: Unable to use normalized textures without EXT_texture_norm16 extension"));let K=b;if(b===s.RED&&(z===s.FLOAT&&(K=s.R32F),z===s.HALF_FLOAT&&(K=s.R16F),z===s.UNSIGNED_BYTE&&(K=s.R8),z===s.UNSIGNED_SHORT&&it&&(K=it.R16_EXT),z===s.SHORT&&it&&(K=it.R16_SNORM_EXT)),b===s.RED_INTEGER&&(z===s.UNSIGNED_BYTE&&(K=s.R8UI),z===s.UNSIGNED_SHORT&&(K=s.R16UI),z===s.UNSIGNED_INT&&(K=s.R32UI),z===s.BYTE&&(K=s.R8I),z===s.SHORT&&(K=s.R16I),z===s.INT&&(K=s.R32I)),b===s.RG&&(z===s.FLOAT&&(K=s.RG32F),z===s.HALF_FLOAT&&(K=s.RG16F),z===s.UNSIGNED_BYTE&&(K=s.RG8),z===s.UNSIGNED_SHORT&&it&&(K=it.RG16_EXT),z===s.SHORT&&it&&(K=it.RG16_SNORM_EXT)),b===s.RG_INTEGER&&(z===s.UNSIGNED_BYTE&&(K=s.RG8UI),z===s.UNSIGNED_SHORT&&(K=s.RG16UI),z===s.UNSIGNED_INT&&(K=s.RG32UI),z===s.BYTE&&(K=s.RG8I),z===s.SHORT&&(K=s.RG16I),z===s.INT&&(K=s.RG32I)),b===s.RGB_INTEGER&&(z===s.UNSIGNED_BYTE&&(K=s.RGB8UI),z===s.UNSIGNED_SHORT&&(K=s.RGB16UI),z===s.UNSIGNED_INT&&(K=s.RGB32UI),z===s.BYTE&&(K=s.RGB8I),z===s.SHORT&&(K=s.RGB16I),z===s.INT&&(K=s.RGB32I)),b===s.RGBA_INTEGER&&(z===s.UNSIGNED_BYTE&&(K=s.RGBA8UI),z===s.UNSIGNED_SHORT&&(K=s.RGBA16UI),z===s.UNSIGNED_INT&&(K=s.RGBA32UI),z===s.BYTE&&(K=s.RGBA8I),z===s.SHORT&&(K=s.RGBA16I),z===s.INT&&(K=s.RGBA32I)),b===s.RGB&&(z===s.UNSIGNED_SHORT&&it&&(K=it.RGB16_EXT),z===s.SHORT&&it&&(K=it.RGB16_SNORM_EXT),z===s.UNSIGNED_INT_5_9_9_9_REV&&(K=s.RGB9_E5),z===s.UNSIGNED_INT_10F_11F_11F_REV&&(K=s.R11F_G11F_B10F)),b===s.RGBA){let J=nt?Rs:Kt.getTransfer(W);z===s.FLOAT&&(K=s.RGBA32F),z===s.HALF_FLOAT&&(K=s.RGBA16F),z===s.UNSIGNED_BYTE&&(K=J===ae?s.SRGB8_ALPHA8:s.RGBA8),z===s.UNSIGNED_SHORT&&it&&(K=it.RGBA16_EXT),z===s.SHORT&&it&&(K=it.RGBA16_SNORM_EXT),z===s.UNSIGNED_SHORT_4_4_4_4&&(K=s.RGBA4),z===s.UNSIGNED_SHORT_5_5_5_1&&(K=s.RGB5_A1)}return(K===s.R16F||K===s.R32F||K===s.RG16F||K===s.RG32F||K===s.RGBA16F||K===s.RGBA32F)&&t.get("EXT_color_buffer_float"),K}function _(A,b){let z;return A?b===null||b===Sn||b===Li?z=s.DEPTH24_STENCIL8:b===mn?z=s.DEPTH32F_STENCIL8:b===us&&(z=s.DEPTH24_STENCIL8,Nt("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")):b===null||b===Sn||b===Li?z=s.DEPTH_COMPONENT24:b===mn?z=s.DEPTH_COMPONENT32F:b===us&&(z=s.DEPTH_COMPONENT16),z}function S(A,b){return M(A)===!0||A.isFramebufferTexture&&A.minFilter!==Fe&&A.minFilter!==Qe?Math.log2(Math.max(b.width,b.height))+1:A.mipmaps.length>0?A.mipmaps.length:A.isCompressedTexture&&Array.isArray(A.image)?b.mipmaps.length:1}function C(A){let b=new WeakRef(A);n.get(A).__ref=b,g.add(b),y.register(A,b,b)}function R(A){let b=n.get(A).__ref;b!==void 0&&(g.delete(b),y.unregister(b))}function I(A){B(A.target)}function D(A){P(A.target)}function B(A){A.removeEventListener("dispose",I),R(A),q(A),A.isVideoTexture&&u.delete(A),A.isHTMLTexture&&f.delete(A)}function P(A){A.removeEventListener("dispose",D),R(A),j(A)}function k(){for(let A of g){let b=A.deref();b!==void 0&&(b.isRenderTarget===!0?P(b):B(b))}g.clear(),f.clear()}function q(A){let b=n.get(A);if(b.__webglInit===void 0)return;let z=A.source,st=h.get(z);if(st){let W=st[b.__cacheKey];W.usedTimes--,W.usedTimes===0&&O(A),Object.keys(st).length===0&&h.delete(z)}n.remove(A)}function O(A){let b=n.get(A);s.deleteTexture(b.__webglTexture);let z=A.source,st=h.get(z);delete st[b.__cacheKey],a.memory.textures--}function j(A){let b=n.get(A);b.__depthDisposeCallback&&b.__depthDisposeCallback();let z=A.depthTexture;if(z&&z.renderTarget===A&&B(z),A.isWebGLCubeRenderTarget)for(let W=0;W<6;W++){if(Array.isArray(b.__webglFramebuffer[W]))for(let nt=0;nt<b.__webglFramebuffer[W].length;nt++)s.deleteFramebuffer(b.__webglFramebuffer[W][nt]);else s.deleteFramebuffer(b.__webglFramebuffer[W]);b.__webglDepthbuffer&&s.deleteRenderbuffer(b.__webglDepthbuffer[W])}else{if(Array.isArray(b.__webglFramebuffer))for(let W=0;W<b.__webglFramebuffer.length;W++)s.deleteFramebuffer(b.__webglFramebuffer[W]);else s.deleteFramebuffer(b.__webglFramebuffer);if(b.__webglDepthbuffer&&s.deleteRenderbuffer(b.__webglDepthbuffer),b.__webglMultisampledFramebuffer&&s.deleteFramebuffer(b.__webglMultisampledFramebuffer),b.__webglColorRenderbuffer)for(let W=0;W<b.__webglColorRenderbuffer.length;W++)b.__webglColorRenderbuffer[W]&&s.deleteRenderbuffer(b.__webglColorRenderbuffer[W]);b.__webglDepthRenderbuffer&&s.deleteRenderbuffer(b.__webglDepthRenderbuffer)}let st=A.textures;for(let W=0,nt=st.length;W<nt;W++){let it=n.get(st[W]);it.__webglTexture&&(s.deleteTexture(it.__webglTexture),a.memory.textures--),n.remove(st[W])}n.remove(A)}let H=0;function $(){H=0}function tt(){return H}function mt(A){H=A}function wt(){let A=H;return A>=i.maxTextures&&Nt("WebGLTextures: Trying to use "+(A+1)+" texture units while this GPU supports only "+i.maxTextures),H+=1,A}function Q(A){let b=[];return b.push(A.wrapS),b.push(A.wrapT),b.push(A.wrapR||0),b.push(A.magFilter),b.push(A.minFilter),b.push(A.anisotropy),b.push(A.internalFormat),b.push(A.format),b.push(A.type),b.push(A.generateMipmaps),b.push(A.mipmapsAutoUpdate),b.push(A.premultiplyAlpha),b.push(A.flipY),b.push(A.unpackAlignment),b.push(A.colorSpace),b.join()}function ct(A,b){let z=n.get(A);if(A.isVideoTexture&&_e(A),A.isRenderTargetTexture===!1&&A.isExternalTexture!==!0&&A.version>0&&z.__version!==A.version){let st=A.image;if(st===null)Nt("WebGLRenderer: Texture marked for update but no image data found.");else if(st.complete===!1)Nt("WebGLRenderer: Texture marked for update but image is incomplete");else{Qt(z,A,b);return}}else A.isExternalTexture&&(z.__webglTexture=A.sourceTexture?A.sourceTexture:null);e.bindTexture(s.TEXTURE_2D,z.__webglTexture,s.TEXTURE0+b)}function yt(A,b){let z=n.get(A);if(A.isRenderTargetTexture===!1&&A.version>0&&z.__version!==A.version){Qt(z,A,b);return}else A.isExternalTexture&&(z.__webglTexture=A.sourceTexture?A.sourceTexture:null);e.bindTexture(s.TEXTURE_2D_ARRAY,z.__webglTexture,s.TEXTURE0+b)}function At(A,b){let z=n.get(A);if(A.isRenderTargetTexture===!1&&A.version>0&&z.__version!==A.version){Qt(z,A,b);return}e.bindTexture(s.TEXTURE_3D,z.__webglTexture,s.TEXTURE0+b)}function lt(A,b){let z=n.get(A);if(A.version>0&&z.__version!==A.version){ie(z,A,b);return}e.bindTexture(s.TEXTURE_CUBE_MAP,z.__webglTexture,s.TEXTURE0+b)}let Rt={[vi]:s.REPEAT,[en]:s.CLAMP_TO_EDGE,[Zr]:s.MIRRORED_REPEAT},te={[Fe]:s.NEAREST,[gh]:s.NEAREST_MIPMAP_NEAREST,[Js]:s.NEAREST_MIPMAP_LINEAR,[Qe]:s.LINEAR,[ya]:s.LINEAR_MIPMAP_NEAREST,[hn]:s.LINEAR_MIPMAP_LINEAR},Ct={[vh]:s.NEVER,[Il]:s.ALWAYS,[Mh]:s.LESS,[Cl]:s.LEQUAL,[Sh]:s.EQUAL,[Pl]:s.GEQUAL,[bh]:s.GREATER,[wh]:s.NOTEQUAL};function $t(A,b){if(b.type===mn&&t.has("OES_texture_float_linear")===!1&&(b.magFilter===Qe||b.magFilter===ya||b.magFilter===Js||b.magFilter===hn||b.minFilter===Qe||b.minFilter===ya||b.minFilter===Js||b.minFilter===hn)&&Nt("WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device."),s.texParameteri(A,s.TEXTURE_WRAP_S,Rt[b.wrapS]),s.texParameteri(A,s.TEXTURE_WRAP_T,Rt[b.wrapT]),(A===s.TEXTURE_3D||A===s.TEXTURE_2D_ARRAY)&&s.texParameteri(A,s.TEXTURE_WRAP_R,Rt[b.wrapR]),s.texParameteri(A,s.TEXTURE_MAG_FILTER,te[b.magFilter]),s.texParameteri(A,s.TEXTURE_MIN_FILTER,te[b.minFilter]),b.compareFunction&&(s.texParameteri(A,s.TEXTURE_COMPARE_MODE,s.COMPARE_REF_TO_TEXTURE),s.texParameteri(A,s.TEXTURE_COMPARE_FUNC,Ct[b.compareFunction])),t.has("EXT_texture_filter_anisotropic")===!0){if(b.magFilter===Fe||b.minFilter!==Js&&b.minFilter!==hn||b.type===mn&&t.has("OES_texture_float_linear")===!1)return;if(b.anisotropy>1||n.get(b).__currentAnisotropy){let z=t.get("EXT_texture_filter_anisotropic");s.texParameterf(A,z.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(b.anisotropy,i.getMaxAnisotropy())),n.get(b).__currentAnisotropy=b.anisotropy}}}function Jt(A,b){let z=!1;A.__webglInit===void 0&&(A.__webglInit=!0,b.addEventListener("dispose",I),C(b));let st=b.source,W=h.get(st);W===void 0&&(W={},h.set(st,W));let nt=Q(b);if(nt!==A.__cacheKey){W[nt]===void 0&&(W[nt]={texture:s.createTexture(),usedTimes:0},a.memory.textures++,z=!0),W[nt].usedTimes++;let it=W[A.__cacheKey];it!==void 0&&(W[A.__cacheKey].usedTimes--,it.usedTimes===0&&O(b)),A.__cacheKey=nt,A.__webglTexture=W[nt].texture}return z}function kt(A,b,z){return Math.floor(Math.floor(A/z)/b)}function It(A,b,z,st){let nt=A.updateRanges;if(nt.length===0)e.texSubImage2D(s.TEXTURE_2D,0,0,0,b.width,b.height,z,st,b.data);else{nt.sort((L,Z)=>L.start-Z.start);let it=0;for(let L=1;L<nt.length;L++){let Z=nt[it],Y=nt[L],at=Z.start+Z.count,et=kt(Y.start,b.width,4),ht=kt(Z.start,b.width,4);Y.start<=at+1&&et===ht&&kt(Y.start+Y.count-1,b.width,4)===et?Z.count=Math.max(Z.count,Y.start+Y.count-Z.start):(++it,nt[it]=Y)}nt.length=it+1;let K=e.getParameter(s.UNPACK_ROW_LENGTH),J=e.getParameter(s.UNPACK_SKIP_PIXELS),ot=e.getParameter(s.UNPACK_SKIP_ROWS);e.pixelStorei(s.UNPACK_ROW_LENGTH,b.width);for(let L=0,Z=nt.length;L<Z;L++){let Y=nt[L],at=Math.floor(Y.start/4),et=Math.ceil(Y.count/4),ht=at%b.width,Tt=Math.floor(at/b.width),Gt=et,rt=1;e.pixelStorei(s.UNPACK_SKIP_PIXELS,ht),e.pixelStorei(s.UNPACK_SKIP_ROWS,Tt),e.texSubImage2D(s.TEXTURE_2D,0,ht,Tt,Gt,rt,z,st,b.data)}A.clearUpdateRanges(),e.pixelStorei(s.UNPACK_ROW_LENGTH,K),e.pixelStorei(s.UNPACK_SKIP_PIXELS,J),e.pixelStorei(s.UNPACK_SKIP_ROWS,ot)}}function Qt(A,b,z){let st=s.TEXTURE_2D;(b.isDataArrayTexture||b.isCompressedArrayTexture)&&(st=s.TEXTURE_2D_ARRAY),b.isData3DTexture&&(st=s.TEXTURE_3D);let W=Jt(A,b),nt=b.source;e.bindTexture(st,A.__webglTexture,s.TEXTURE0+z);let it=n.get(nt);if(nt.version!==it.__version||W===!0){if(e.activeTexture(s.TEXTURE0+z),(typeof ImageBitmap<"u"&&b.image instanceof ImageBitmap)===!1){let rt=Kt.getPrimaries(Kt.workingColorSpace),Pt=b.colorSpace===Tn?null:Kt.getPrimaries(b.colorSpace),Ht=b.colorSpace===Tn||rt===Pt?s.NONE:s.BROWSER_DEFAULT_WEBGL;e.pixelStorei(s.UNPACK_FLIP_Y_WEBGL,b.flipY),e.pixelStorei(s.UNPACK_PREMULTIPLY_ALPHA_WEBGL,b.premultiplyAlpha),e.pixelStorei(s.UNPACK_COLORSPACE_CONVERSION_WEBGL,Ht)}e.pixelStorei(s.UNPACK_ALIGNMENT,b.unpackAlignment);let J=x(b.image,!1,i.maxTextureSize);J=Lt(b,J);let ot=r.convert(b.format,b.colorSpace),L=r.convert(b.type),Z=w(b.internalFormat,ot,L,b.normalized,b.colorSpace,b.isVideoTexture);$t(st,b);let Y,at=b.mipmaps,et=b.isVideoTexture!==!0,ht=it.__version===void 0||W===!0,Tt=nt.dataReady,Gt=S(b,J);if(b.isDepthTexture)Z=_(b.format===Kn,b.type),ht&&(et?e.texStorage2D(s.TEXTURE_2D,1,Z,J.width,J.height):e.texImage2D(s.TEXTURE_2D,0,Z,J.width,J.height,0,ot,L,null));else if(b.isDataTexture)if(at.length>0){et&&ht&&e.texStorage2D(s.TEXTURE_2D,Gt,Z,at[0].width,at[0].height);for(let rt=0,Pt=at.length;rt<Pt;rt++)Y=at[rt],et?Tt&&e.texSubImage2D(s.TEXTURE_2D,rt,0,0,Y.width,Y.height,ot,L,Y.data):e.texImage2D(s.TEXTURE_2D,rt,Z,Y.width,Y.height,0,ot,L,Y.data);b.generateMipmaps=!1}else et?(ht&&e.texStorage2D(s.TEXTURE_2D,Gt,Z,J.width,J.height),Tt&&It(b,J,ot,L)):e.texImage2D(s.TEXTURE_2D,0,Z,J.width,J.height,0,ot,L,J.data);else if(b.isCompressedTexture)if(b.isCompressedArrayTexture){et&&ht&&e.texStorage3D(s.TEXTURE_2D_ARRAY,Gt,Z,at[0].width,at[0].height,J.depth);for(let rt=0,Pt=at.length;rt<Pt;rt++)if(Y=at[rt],b.format!==wn)if(ot!==null)if(et){if(Tt)if(b.layerUpdates.size>0){let Ht=Bl(Y.width,Y.height,b.format,b.type);for(let gt of b.layerUpdates){let le=Y.data.subarray(gt*Ht/Y.data.BYTES_PER_ELEMENT,(gt+1)*Ht/Y.data.BYTES_PER_ELEMENT);e.compressedTexSubImage3D(s.TEXTURE_2D_ARRAY,rt,0,0,gt,Y.width,Y.height,1,ot,le)}}else e.compressedTexSubImage3D(s.TEXTURE_2D_ARRAY,rt,0,0,0,Y.width,Y.height,J.depth,ot,Y.data)}else e.compressedTexImage3D(s.TEXTURE_2D_ARRAY,rt,Z,Y.width,Y.height,J.depth,0,Y.data,0,0);else Nt("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else et?Tt&&e.texSubImage3D(s.TEXTURE_2D_ARRAY,rt,0,0,0,Y.width,Y.height,J.depth,ot,L,Y.data):e.texImage3D(s.TEXTURE_2D_ARRAY,rt,Z,Y.width,Y.height,J.depth,0,ot,L,Y.data);b.layerUpdates.size>0&&b.clearLayerUpdates()}else{et&&ht&&e.texStorage2D(s.TEXTURE_2D,Gt,Z,at[0].width,at[0].height);for(let rt=0,Pt=at.length;rt<Pt;rt++)Y=at[rt],b.format!==wn?ot!==null?et?Tt&&e.compressedTexSubImage2D(s.TEXTURE_2D,rt,0,0,Y.width,Y.height,ot,Y.data):e.compressedTexImage2D(s.TEXTURE_2D,rt,Z,Y.width,Y.height,0,Y.data):Nt("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):et?Tt&&e.texSubImage2D(s.TEXTURE_2D,rt,0,0,Y.width,Y.height,ot,L,Y.data):e.texImage2D(s.TEXTURE_2D,rt,Z,Y.width,Y.height,0,ot,L,Y.data)}else if(b.isDataArrayTexture)if(et){if(ht&&e.texStorage3D(s.TEXTURE_2D_ARRAY,Gt,Z,J.width,J.height,J.depth),Tt)if(b.layerUpdates.size>0){let rt=Bl(J.width,J.height,b.format,b.type);for(let Pt of b.layerUpdates){let Ht=J.data.subarray(Pt*rt/J.data.BYTES_PER_ELEMENT,(Pt+1)*rt/J.data.BYTES_PER_ELEMENT);e.texSubImage3D(s.TEXTURE_2D_ARRAY,0,0,0,Pt,J.width,J.height,1,ot,L,Ht)}b.clearLayerUpdates()}else e.texSubImage3D(s.TEXTURE_2D_ARRAY,0,0,0,0,J.width,J.height,J.depth,ot,L,J.data)}else e.texImage3D(s.TEXTURE_2D_ARRAY,0,Z,J.width,J.height,J.depth,0,ot,L,J.data);else if(b.isData3DTexture)et?(ht&&e.texStorage3D(s.TEXTURE_3D,Gt,Z,J.width,J.height,J.depth),Tt&&e.texSubImage3D(s.TEXTURE_3D,0,0,0,0,J.width,J.height,J.depth,ot,L,J.data)):e.texImage3D(s.TEXTURE_3D,0,Z,J.width,J.height,J.depth,0,ot,L,J.data);else if(b.isFramebufferTexture){if(ht)if(et)e.texStorage2D(s.TEXTURE_2D,Gt,Z,J.width,J.height);else{let rt=J.width,Pt=J.height;for(let Ht=0;Ht<Gt;Ht++)e.texImage2D(s.TEXTURE_2D,Ht,Z,rt,Pt,0,ot,L,null),rt>>=1,Pt>>=1}}else if(b.isHTMLTexture){if("texElementImage2D"in s){let rt=s.canvas;if(rt.hasAttribute("layoutsubtree")||rt.setAttribute("layoutsubtree","true"),J.parentNode!==rt){rt.appendChild(J),f.add(b),rt.onpaint=Pt=>{let Ht=Pt.changedElements;for(let gt of f)Ht.includes(gt.image)&&(gt.needsUpdate=!0)},rt.requestPaint();return}if(s.texElementImage2D.length===3)s.texElementImage2D(s.TEXTURE_2D,s.RGBA8,J);else{let Ht=s.RGBA,gt=s.RGBA,le=s.UNSIGNED_BYTE;s.texElementImage2D(s.TEXTURE_2D,0,Ht,gt,le,J)}s.texParameteri(s.TEXTURE_2D,s.TEXTURE_MIN_FILTER,s.LINEAR),s.texParameteri(s.TEXTURE_2D,s.TEXTURE_WRAP_S,s.CLAMP_TO_EDGE),s.texParameteri(s.TEXTURE_2D,s.TEXTURE_WRAP_T,s.CLAMP_TO_EDGE)}}else if(at.length>0){if(et&&ht){let rt=Ut(at[0]);e.texStorage2D(s.TEXTURE_2D,Gt,Z,rt.width,rt.height)}for(let rt=0,Pt=at.length;rt<Pt;rt++)Y=at[rt],et?Tt&&e.texSubImage2D(s.TEXTURE_2D,rt,0,0,ot,L,Y):e.texImage2D(s.TEXTURE_2D,rt,Z,ot,L,Y);b.generateMipmaps=!1}else if(et){if(ht){let rt=Ut(J);e.texStorage2D(s.TEXTURE_2D,Gt,Z,rt.width,rt.height)}Tt&&e.texSubImage2D(s.TEXTURE_2D,0,0,0,ot,L,J)}else e.texImage2D(s.TEXTURE_2D,0,Z,ot,L,J);M(b)&&b.mipmapsAutoUpdate===!0&&v(st),it.__version=nt.version,b.onUpdate&&b.onUpdate(b)}A.__version=b.version}function ie(A,b,z){if(b.image.length!==6)return;let st=Jt(A,b),W=b.source;e.bindTexture(s.TEXTURE_CUBE_MAP,A.__webglTexture,s.TEXTURE0+z);let nt=n.get(W);if(W.version!==nt.__version||st===!0){e.activeTexture(s.TEXTURE0+z);let it=Kt.getPrimaries(Kt.workingColorSpace),K=b.colorSpace===Tn?null:Kt.getPrimaries(b.colorSpace),J=b.colorSpace===Tn||it===K?s.NONE:s.BROWSER_DEFAULT_WEBGL;e.pixelStorei(s.UNPACK_FLIP_Y_WEBGL,b.flipY),e.pixelStorei(s.UNPACK_PREMULTIPLY_ALPHA_WEBGL,b.premultiplyAlpha),e.pixelStorei(s.UNPACK_ALIGNMENT,b.unpackAlignment),e.pixelStorei(s.UNPACK_COLORSPACE_CONVERSION_WEBGL,J);let ot=b.isCompressedTexture||b.image[0].isCompressedTexture,L=b.image[0]&&b.image[0].isDataTexture,Z=[];for(let gt=0;gt<6;gt++)!ot&&!L?Z[gt]=x(b.image[gt],!0,i.maxCubemapSize):Z[gt]=L?b.image[gt].image:b.image[gt],Z[gt]=Lt(b,Z[gt]);let Y=Z[0],at=r.convert(b.format,b.colorSpace),et=r.convert(b.type),ht=w(b.internalFormat,at,et,b.normalized,b.colorSpace),Tt=b.isVideoTexture!==!0,Gt=nt.__version===void 0||st===!0,rt=W.dataReady,Pt=S(b,Y);$t(s.TEXTURE_CUBE_MAP,b);let Ht;if(b.isDepthTexture){if(ht=_(b.format===Kn,b.type),Gt)if(Tt)e.texStorage2D(s.TEXTURE_CUBE_MAP,1,ht,Y.width,Y.height);else for(let gt=0;gt<6;gt++)e.texImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+gt,0,ht,Y.width,Y.height,0,at,et,null)}else if(ot){Tt&&Gt&&e.texStorage2D(s.TEXTURE_CUBE_MAP,Pt,ht,Y.width,Y.height);for(let gt=0;gt<6;gt++){Ht=Z[gt].mipmaps;for(let le=0;le<Ht.length;le++){let Le=Ht[le];b.format!==wn?at!==null?Tt?rt&&e.compressedTexSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+gt,le,0,0,Le.width,Le.height,at,Le.data):e.compressedTexImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+gt,le,ht,Le.width,Le.height,0,Le.data):Nt("WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()"):Tt?rt&&e.texSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+gt,le,0,0,Le.width,Le.height,at,et,Le.data):e.texImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+gt,le,ht,Le.width,Le.height,0,at,et,Le.data)}}}else{if(Ht=b.mipmaps,Tt&&Gt){Ht.length>0&&Pt++;let gt=Ut(Z[0]);e.texStorage2D(s.TEXTURE_CUBE_MAP,Pt,ht,gt.width,gt.height)}for(let gt=0;gt<6;gt++)if(L){Tt?rt&&e.texSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+gt,0,0,0,Z[gt].width,Z[gt].height,at,et,Z[gt].data):e.texImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+gt,0,ht,Z[gt].width,Z[gt].height,0,at,et,Z[gt].data);for(let le=0;le<Ht.length;le++){let Jn=Ht[le].image[gt].image;Tt?rt&&e.texSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+gt,le+1,0,0,Jn.width,Jn.height,at,et,Jn.data):e.texImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+gt,le+1,ht,Jn.width,Jn.height,0,at,et,Jn.data)}}else{Tt?rt&&e.texSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+gt,0,0,0,at,et,Z[gt]):e.texImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+gt,0,ht,at,et,Z[gt]);for(let le=0;le<Ht.length;le++){let Le=Ht[le];Tt?rt&&e.texSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+gt,le+1,0,0,at,et,Le.image[gt]):e.texImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+gt,le+1,ht,at,et,Le.image[gt])}}}M(b)&&b.mipmapsAutoUpdate===!0&&v(s.TEXTURE_CUBE_MAP),nt.__version=W.version,b.onUpdate&&b.onUpdate(b)}A.__version=b.version}function qt(A,b,z,st,W,nt){let it=r.convert(z.format,z.colorSpace),K=r.convert(z.type),J=w(z.internalFormat,it,K,z.normalized,z.colorSpace),ot=n.get(b),L=n.get(z);if(L.__renderTarget=b,!ot.__hasExternalTextures){let Z=Math.max(1,b.width>>nt),Y=Math.max(1,b.height>>nt);W===s.TEXTURE_3D||W===s.TEXTURE_2D_ARRAY?e.texImage3D(W,nt,J,Z,Y,b.depth,0,it,K,null):e.texImage2D(W,nt,J,Z,Y,0,it,K,null)}e.bindFramebuffer(s.FRAMEBUFFER,A),ut(b)?o.framebufferTexture2DMultisampleEXT(s.FRAMEBUFFER,st,W,L.__webglTexture,0,oe(b)):(W===s.TEXTURE_2D||W>=s.TEXTURE_CUBE_MAP_POSITIVE_X&&W<=s.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&s.framebufferTexture2D(s.FRAMEBUFFER,st,W,L.__webglTexture,nt),e.bindFramebuffer(s.FRAMEBUFFER,null)}function Se(A,b,z){if(s.bindRenderbuffer(s.RENDERBUFFER,A),b.depthBuffer){let st=b.depthTexture,W=st&&st.isDepthTexture?st.type:null,nt=_(b.stencilBuffer,W),it=b.stencilBuffer?s.DEPTH_STENCIL_ATTACHMENT:s.DEPTH_ATTACHMENT;ut(b)?o.renderbufferStorageMultisampleEXT(s.RENDERBUFFER,oe(b),nt,b.width,b.height):z?s.renderbufferStorageMultisample(s.RENDERBUFFER,oe(b),nt,b.width,b.height):s.renderbufferStorage(s.RENDERBUFFER,nt,b.width,b.height),s.framebufferRenderbuffer(s.FRAMEBUFFER,it,s.RENDERBUFFER,A)}else{let st=b.textures;for(let W=0;W<st.length;W++){let nt=st[W],it=r.convert(nt.format,nt.colorSpace),K=r.convert(nt.type),J=w(nt.internalFormat,it,K,nt.normalized,nt.colorSpace);ut(b)?o.renderbufferStorageMultisampleEXT(s.RENDERBUFFER,oe(b),J,b.width,b.height):z?s.renderbufferStorageMultisample(s.RENDERBUFFER,oe(b),J,b.width,b.height):s.renderbufferStorage(s.RENDERBUFFER,J,b.width,b.height)}}s.bindRenderbuffer(s.RENDERBUFFER,null)}function ue(A,b,z){let st=b.isWebGLCubeRenderTarget===!0;if(e.bindFramebuffer(s.FRAMEBUFFER,A),!(b.depthTexture&&b.depthTexture.isDepthTexture))throw new Error("THREE.WebGLTextures: renderTarget.depthTexture must be an instance of THREE.DepthTexture.");let W=n.get(b.depthTexture);W.__renderTarget=b;let nt=st?b.depthTexture.image[0]:b.depthTexture.image;(!W.__webglTexture||nt.width!==b.width||nt.height!==b.height)&&(nt.width=b.width,nt.height=b.height,b.depthTexture.needsUpdate=!0),st?lt(b.depthTexture,0):ct(b.depthTexture,0);let it=W.__webglTexture,K=oe(b),J=st?s.TEXTURE_CUBE_MAP_POSITIVE_X+z:s.TEXTURE_2D,ot=b.depthTexture.format===Kn?s.DEPTH_STENCIL_ATTACHMENT:s.DEPTH_ATTACHMENT;if(b.depthTexture.format===Hn)ut(b)?o.framebufferTexture2DMultisampleEXT(s.FRAMEBUFFER,ot,J,it,0,K):s.framebufferTexture2D(s.FRAMEBUFFER,ot,J,it,0);else if(b.depthTexture.format===Kn)ut(b)?o.framebufferTexture2DMultisampleEXT(s.FRAMEBUFFER,ot,J,it,0,K):s.framebufferTexture2D(s.FRAMEBUFFER,ot,J,it,0);else throw new Error("THREE.WebGLTextures: Unknown depthTexture format.")}function Be(A){let b=n.get(A),z=A.isWebGLCubeRenderTarget===!0;if(b.__boundDepthTexture!==A.depthTexture){let st=A.depthTexture;if(b.__depthDisposeCallback&&b.__depthDisposeCallback(),st){let W=()=>{delete b.__boundDepthTexture,delete b.__depthDisposeCallback,st.removeEventListener("dispose",W)};st.addEventListener("dispose",W),b.__depthDisposeCallback=W}b.__boundDepthTexture=st}if(A.depthTexture&&!b.__autoAllocateDepthBuffer)if(z)for(let st=0;st<6;st++)ue(b.__webglFramebuffer[st],A,st);else A.texture.mipmaps.length>0?ue(b.__webglFramebuffer[0],A,0):ue(b.__webglFramebuffer,A,0);else if(z){b.__webglDepthbuffer=[];for(let st=0;st<6;st++)if(e.bindFramebuffer(s.FRAMEBUFFER,b.__webglFramebuffer[st]),b.__webglDepthbuffer[st]===void 0)b.__webglDepthbuffer[st]=s.createRenderbuffer(),Se(b.__webglDepthbuffer[st],A,!1);else{let W=A.stencilBuffer?s.DEPTH_STENCIL_ATTACHMENT:s.DEPTH_ATTACHMENT,nt=b.__webglDepthbuffer[st];s.bindRenderbuffer(s.RENDERBUFFER,nt),s.framebufferRenderbuffer(s.FRAMEBUFFER,W,s.RENDERBUFFER,nt)}}else if(A.texture.mipmaps.length>0?e.bindFramebuffer(s.FRAMEBUFFER,b.__webglFramebuffer[0]):e.bindFramebuffer(s.FRAMEBUFFER,b.__webglFramebuffer),b.__webglDepthbuffer===void 0)b.__webglDepthbuffer=s.createRenderbuffer(),Se(b.__webglDepthbuffer,A,!1);else{let W=A.stencilBuffer?s.DEPTH_STENCIL_ATTACHMENT:s.DEPTH_ATTACHMENT,nt=b.__webglDepthbuffer;s.bindRenderbuffer(s.RENDERBUFFER,nt),s.framebufferRenderbuffer(s.FRAMEBUFFER,W,s.RENDERBUFFER,nt)}e.bindFramebuffer(s.FRAMEBUFFER,null)}function Ve(A,b,z){let st=n.get(A);b!==void 0&&qt(st.__webglFramebuffer,A,A.texture,s.COLOR_ATTACHMENT0,s.TEXTURE_2D,0),z!==void 0&&Be(A)}function $e(A){let b=A.texture,z=n.get(A),st=n.get(b);A.addEventListener("dispose",D),C(A);let W=A.textures,nt=A.isWebGLCubeRenderTarget===!0,it=W.length>1;if(it||(st.__webglTexture===void 0&&(st.__webglTexture=s.createTexture()),st.__version=b.version,a.memory.textures++),nt){z.__webglFramebuffer=[];for(let K=0;K<6;K++)if(b.mipmaps.length>0){z.__webglFramebuffer[K]=[];for(let J=0;J<b.mipmaps.length;J++)z.__webglFramebuffer[K][J]=s.createFramebuffer()}else z.__webglFramebuffer[K]=s.createFramebuffer()}else{if(b.mipmaps.length>0){z.__webglFramebuffer=[];for(let K=0;K<b.mipmaps.length;K++)z.__webglFramebuffer[K]=s.createFramebuffer()}else z.__webglFramebuffer=s.createFramebuffer();if(it)for(let K=0,J=W.length;K<J;K++){let ot=n.get(W[K]);ot.__webglTexture===void 0&&(ot.__webglTexture=s.createTexture(),a.memory.textures++)}if(A.samples>0&&ut(A)===!1){z.__webglMultisampledFramebuffer=s.createFramebuffer(),z.__webglColorRenderbuffer=[],e.bindFramebuffer(s.FRAMEBUFFER,z.__webglMultisampledFramebuffer);for(let K=0;K<W.length;K++){let J=W[K];z.__webglColorRenderbuffer[K]=s.createRenderbuffer(),s.bindRenderbuffer(s.RENDERBUFFER,z.__webglColorRenderbuffer[K]);let ot=r.convert(J.format,J.colorSpace),L=r.convert(J.type),Z=w(J.internalFormat,ot,L,J.normalized,J.colorSpace,A.isXRRenderTarget===!0),Y=oe(A);s.renderbufferStorageMultisample(s.RENDERBUFFER,Y,Z,A.width,A.height),s.framebufferRenderbuffer(s.FRAMEBUFFER,s.COLOR_ATTACHMENT0+K,s.RENDERBUFFER,z.__webglColorRenderbuffer[K])}s.bindRenderbuffer(s.RENDERBUFFER,null),A.depthBuffer&&(z.__webglDepthRenderbuffer=s.createRenderbuffer(),Se(z.__webglDepthRenderbuffer,A,!0)),e.bindFramebuffer(s.FRAMEBUFFER,null)}}if(nt){e.bindTexture(s.TEXTURE_CUBE_MAP,st.__webglTexture),$t(s.TEXTURE_CUBE_MAP,b);for(let K=0;K<6;K++)if(b.mipmaps.length>0)for(let J=0;J<b.mipmaps.length;J++)qt(z.__webglFramebuffer[K][J],A,b,s.COLOR_ATTACHMENT0,s.TEXTURE_CUBE_MAP_POSITIVE_X+K,J);else qt(z.__webglFramebuffer[K],A,b,s.COLOR_ATTACHMENT0,s.TEXTURE_CUBE_MAP_POSITIVE_X+K,0);M(b)?v(s.TEXTURE_CUBE_MAP):b.mipmaps.length>0&&s.texParameteri(s.TEXTURE_CUBE_MAP,s.TEXTURE_MAX_LEVEL,b.mipmaps.length-1),e.unbindTexture()}else if(it){for(let K=0,J=W.length;K<J;K++){let ot=W[K],L=n.get(ot),Z=s.TEXTURE_2D;(A.isWebGL3DRenderTarget||A.isWebGLArrayRenderTarget)&&(Z=A.isWebGL3DRenderTarget?s.TEXTURE_3D:s.TEXTURE_2D_ARRAY),e.bindTexture(Z,L.__webglTexture),$t(Z,ot),qt(z.__webglFramebuffer,A,ot,s.COLOR_ATTACHMENT0+K,Z,0),M(ot)&&v(Z)}e.unbindTexture()}else{let K=s.TEXTURE_2D;if((A.isWebGL3DRenderTarget||A.isWebGLArrayRenderTarget)&&(K=A.isWebGL3DRenderTarget?s.TEXTURE_3D:s.TEXTURE_2D_ARRAY),e.bindTexture(K,st.__webglTexture),$t(K,b),b.mipmaps.length>0)for(let J=0;J<b.mipmaps.length;J++)qt(z.__webglFramebuffer[J],A,b,s.COLOR_ATTACHMENT0,K,J);else qt(z.__webglFramebuffer,A,b,s.COLOR_ATTACHMENT0,K,0);M(b)?v(K):b.mipmaps.length>0&&s.texParameteri(K,s.TEXTURE_MAX_LEVEL,b.mipmaps.length-1),e.unbindTexture()}A.depthBuffer&&Be(A)}function F(A){let b=A.textures;for(let z=0,st=b.length;z<st;z++){let W=b[z];if(M(W)&&W.mipmapsAutoUpdate===!0){let nt=T(A),it=n.get(W).__webglTexture;e.bindTexture(nt,it),v(nt),e.unbindTexture()}}}let tn=[];function de(A){if(A.samples>0){if(ut(A)===!1){let b=A.textures,z=A.width,st=A.height,W=s.COLOR_BUFFER_BIT,nt=A.stencilBuffer?s.DEPTH_STENCIL_ATTACHMENT:s.DEPTH_ATTACHMENT,it=n.get(A),K=b.length>1;if(K)for(let ot=0;ot<b.length;ot++)e.bindFramebuffer(s.FRAMEBUFFER,it.__webglMultisampledFramebuffer),s.framebufferRenderbuffer(s.FRAMEBUFFER,s.COLOR_ATTACHMENT0+ot,s.RENDERBUFFER,null),e.bindFramebuffer(s.FRAMEBUFFER,it.__webglFramebuffer),s.framebufferTexture2D(s.DRAW_FRAMEBUFFER,s.COLOR_ATTACHMENT0+ot,s.TEXTURE_2D,null,0);e.bindFramebuffer(s.READ_FRAMEBUFFER,it.__webglMultisampledFramebuffer),A.texture.mipmaps.length>0?e.bindFramebuffer(s.DRAW_FRAMEBUFFER,it.__webglFramebuffer[0]):e.bindFramebuffer(s.DRAW_FRAMEBUFFER,it.__webglFramebuffer);for(let ot=0;ot<b.length;ot++){if(A.resolveDepthBuffer&&(A.depthBuffer&&(W|=s.DEPTH_BUFFER_BIT),A.stencilBuffer&&A.resolveStencilBuffer&&(W|=s.STENCIL_BUFFER_BIT)),K){s.framebufferRenderbuffer(s.READ_FRAMEBUFFER,s.COLOR_ATTACHMENT0,s.RENDERBUFFER,it.__webglColorRenderbuffer[ot]);let L=n.get(b[ot]).__webglTexture;s.framebufferTexture2D(s.DRAW_FRAMEBUFFER,s.COLOR_ATTACHMENT0,s.TEXTURE_2D,L,0)}s.blitFramebuffer(0,0,z,st,0,0,z,st,W,s.NEAREST),l===!0&&(tn.length=0,tn.push(s.COLOR_ATTACHMENT0+ot),A.depthBuffer&&A.storeMultisampledDepthBuffer===!1&&tn.push(nt),s.invalidateFramebuffer(s.READ_FRAMEBUFFER,tn))}if(e.bindFramebuffer(s.READ_FRAMEBUFFER,null),e.bindFramebuffer(s.DRAW_FRAMEBUFFER,null),K)for(let ot=0;ot<b.length;ot++){e.bindFramebuffer(s.FRAMEBUFFER,it.__webglMultisampledFramebuffer),s.framebufferRenderbuffer(s.FRAMEBUFFER,s.COLOR_ATTACHMENT0+ot,s.RENDERBUFFER,it.__webglColorRenderbuffer[ot]);let L=n.get(b[ot]).__webglTexture;e.bindFramebuffer(s.FRAMEBUFFER,it.__webglFramebuffer),s.framebufferTexture2D(s.DRAW_FRAMEBUFFER,s.COLOR_ATTACHMENT0+ot,s.TEXTURE_2D,L,0)}e.bindFramebuffer(s.DRAW_FRAMEBUFFER,it.__webglMultisampledFramebuffer)}else if(A.depthBuffer&&A.storeMultisampledDepthBuffer===!1&&l){let b=A.stencilBuffer?s.DEPTH_STENCIL_ATTACHMENT:s.DEPTH_ATTACHMENT;s.invalidateFramebuffer(s.DRAW_FRAMEBUFFER,[b])}}}function oe(A){return Math.min(i.maxSamples,A.samples)}function ut(A){let b=n.get(A);return A.samples>0&&t.has("WEBGL_multisampled_render_to_texture")===!0&&b.__useRenderToTexture!==!1}function _e(A){let b=a.render.frame;u.get(A)!==b&&(u.set(A,b),A.update())}function Lt(A,b){let z=A.colorSpace,st=A.format,W=A.type;return A.isCompressedTexture===!0||A.isVideoTexture===!0||z!==As&&z!==Tn&&(Kt.getTransfer(z)===ae?(st!==wn||W!==nn)&&Nt("WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType."):Ot("WebGLTextures: Unsupported texture color space:",z)),b}function Ut(A){return typeof HTMLImageElement<"u"&&A instanceof HTMLImageElement?(c.width=A.naturalWidth||A.width,c.height=A.naturalHeight||A.height):typeof VideoFrame<"u"&&A instanceof VideoFrame?(c.width=A.displayWidth,c.height=A.displayHeight):(c.width=A.width,c.height=A.height),c}this.allocateTextureUnit=wt,this.resetTextureUnits=$,this.getTextureUnits=tt,this.setTextureUnits=mt,this.setTexture2D=ct,this.setTexture2DArray=yt,this.setTexture3D=At,this.setTextureCube=lt,this.rebindTextures=Ve,this.setupRenderTarget=$e,this.updateRenderTargetMipmap=F,this.updateMultisampleRenderTarget=de,this.setupDepthRenderbuffer=Be,this.setupFrameBufferTexture=qt,this.useMultisampledRTT=ut,this.dispose=k}function lg(s,t){function e(n,i=Tn){let r,a=Kt.getTransfer(i);if(n===nn)return s.UNSIGNED_BYTE;if(n===Ma)return s.UNSIGNED_SHORT_4_4_4_4;if(n===Sa)return s.UNSIGNED_SHORT_5_5_5_1;if(n===Tl)return s.UNSIGNED_INT_5_9_9_9_REV;if(n===El)return s.UNSIGNED_INT_10F_11F_11F_REV;if(n===bl)return s.BYTE;if(n===wl)return s.SHORT;if(n===us)return s.UNSIGNED_SHORT;if(n===va)return s.INT;if(n===Sn)return s.UNSIGNED_INT;if(n===mn)return s.FLOAT;if(n===bn)return s.HALF_FLOAT;if(n===Al)return s.ALPHA;if(n===Rl)return s.RGB;if(n===wn)return s.RGBA;if(n===Hn)return s.DEPTH_COMPONENT;if(n===Kn)return s.DEPTH_STENCIL;if(n===ba)return s.RED;if(n===wa)return s.RED_INTEGER;if(n===hi)return s.RG;if(n===Ta)return s.RG_INTEGER;if(n===Ea)return s.RGBA_INTEGER;if(n===Qs||n===js||n===tr||n===er)if(a===ae)if(r=t.get("WEBGL_compressed_texture_s3tc_srgb"),r!==null){if(n===Qs)return r.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(n===js)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(n===tr)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(n===er)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(r=t.get("WEBGL_compressed_texture_s3tc"),r!==null){if(n===Qs)return r.COMPRESSED_RGB_S3TC_DXT1_EXT;if(n===js)return r.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(n===tr)return r.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(n===er)return r.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(n===Aa||n===Ra||n===Ca||n===Pa)if(r=t.get("WEBGL_compressed_texture_pvrtc"),r!==null){if(n===Aa)return r.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(n===Ra)return r.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(n===Ca)return r.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(n===Pa)return r.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(n===Ia||n===La||n===Da||n===Na||n===Fa||n===nr||n===Ua)if(r=t.get("WEBGL_compressed_texture_etc"),r!==null){if(n===Ia||n===La)return a===ae?r.COMPRESSED_SRGB8_ETC2:r.COMPRESSED_RGB8_ETC2;if(n===Da)return a===ae?r.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:r.COMPRESSED_RGBA8_ETC2_EAC;if(n===Na)return r.COMPRESSED_R11_EAC;if(n===Fa)return r.COMPRESSED_SIGNED_R11_EAC;if(n===nr)return r.COMPRESSED_RG11_EAC;if(n===Ua)return r.COMPRESSED_SIGNED_RG11_EAC}else return null;if(n===Oa||n===Ba||n===ka||n===za||n===Ga||n===Ha||n===Va||n===Wa||n===qa||n===Xa||n===Ya||n===Ka||n===Za||n===$a)if(r=t.get("WEBGL_compressed_texture_astc"),r!==null){if(n===Oa)return a===ae?r.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:r.COMPRESSED_RGBA_ASTC_4x4_KHR;if(n===Ba)return a===ae?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:r.COMPRESSED_RGBA_ASTC_5x4_KHR;if(n===ka)return a===ae?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:r.COMPRESSED_RGBA_ASTC_5x5_KHR;if(n===za)return a===ae?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:r.COMPRESSED_RGBA_ASTC_6x5_KHR;if(n===Ga)return a===ae?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:r.COMPRESSED_RGBA_ASTC_6x6_KHR;if(n===Ha)return a===ae?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:r.COMPRESSED_RGBA_ASTC_8x5_KHR;if(n===Va)return a===ae?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:r.COMPRESSED_RGBA_ASTC_8x6_KHR;if(n===Wa)return a===ae?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:r.COMPRESSED_RGBA_ASTC_8x8_KHR;if(n===qa)return a===ae?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:r.COMPRESSED_RGBA_ASTC_10x5_KHR;if(n===Xa)return a===ae?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:r.COMPRESSED_RGBA_ASTC_10x6_KHR;if(n===Ya)return a===ae?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:r.COMPRESSED_RGBA_ASTC_10x8_KHR;if(n===Ka)return a===ae?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:r.COMPRESSED_RGBA_ASTC_10x10_KHR;if(n===Za)return a===ae?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:r.COMPRESSED_RGBA_ASTC_12x10_KHR;if(n===$a)return a===ae?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:r.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(n===Ja||n===Qa||n===ja)if(r=t.get("EXT_texture_compression_bptc"),r!==null){if(n===Ja)return a===ae?r.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:r.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(n===Qa)return r.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(n===ja)return r.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(n===to||n===eo||n===ir||n===no)if(r=t.get("EXT_texture_compression_rgtc"),r!==null){if(n===to)return r.COMPRESSED_RED_RGTC1_EXT;if(n===eo)return r.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(n===ir)return r.COMPRESSED_RED_GREEN_RGTC2_EXT;if(n===no)return r.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;return n===Li?s.UNSIGNED_INT_24_8:s[n]!==void 0?s[n]:null}return{convert:e}}var cg=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,hg=`
uniform sampler2DArray depthColor;
uniform float depthWidth;
uniform float depthHeight;

void main() {

	vec2 coord = vec2( gl_FragCoord.x / depthWidth, gl_FragCoord.y / depthHeight );

	if ( coord.x >= 1.0 ) {

		gl_FragDepth = texture( depthColor, vec3( coord.x - 1.0, coord.y, 1 ) ).r;

	} else {

		gl_FragDepth = texture( depthColor, vec3( coord.x, coord.y, 0 ) ).r;

	}

}`,Ql=class{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(t,e){if(this.texture===null){let n=new Gs(t.texture);(t.depthNear!==e.depthNear||t.depthFar!==e.depthFar)&&(this.depthNear=t.depthNear,this.depthFar=t.depthFar),this.texture=n}}getMesh(t){if(this.texture!==null&&this.mesh===null){let e=t.cameras[0].viewport,n=new pn({vertexShader:cg,fragmentShader:hg,uniforms:{depthColor:{value:this.texture},depthWidth:{value:e.z},depthHeight:{value:e.w}}});this.mesh=new Ft(new Vs(20,20),n)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}},jl=class extends An{constructor(t,e){super();let n=this,i=null,r=1,a=null,o="local-floor",l=1,c=null,u=null,f=null,d=null,h=null,g=null,y=typeof XRWebGLBinding<"u",p=new Ql,m={},x=e.getContextAttributes(),M=null,v=null,T=[],w=[],_=new Vt,S=null,C=null,R=new ze;R.viewport=new ge;let I=new ze;I.viewport=new ge;let D=[R,I],B=new ma,P=null,k=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(Q){let ct=T[Q];return ct===void 0&&(ct=new ss,T[Q]=ct),ct.getTargetRaySpace()},this.getControllerGrip=function(Q){let ct=T[Q];return ct===void 0&&(ct=new ss,T[Q]=ct),ct.getGripSpace()},this.getHand=function(Q){let ct=T[Q];return ct===void 0&&(ct=new ss,T[Q]=ct),ct.getHandSpace()};function q(Q){let ct=w.indexOf(Q.inputSource);if(ct===-1)return;let yt=T[ct];yt!==void 0&&(yt.update(Q.inputSource,Q.frame,c||a),yt.dispatchEvent({type:Q.type,data:Q.inputSource}))}function O(){i.removeEventListener("select",q),i.removeEventListener("selectstart",q),i.removeEventListener("selectend",q),i.removeEventListener("squeeze",q),i.removeEventListener("squeezestart",q),i.removeEventListener("squeezeend",q),i.removeEventListener("end",O),i.removeEventListener("inputsourceschange",j);for(let Q=0;Q<T.length;Q++){let ct=w[Q];ct!==null&&(w[Q]=null,T[Q].disconnect(ct))}P=null,k=null,p.reset();for(let Q in m)delete m[Q];if(t.setRenderTarget(M),h=null,d=null,f=null,i=null,v=null,wt.stop(),n.isPresenting=!1,t.setPixelRatio(S),t.setSize(_.width,_.height,!1),C!==null){let Q=C.camera;Q.fov=C.fov,Q.zoom=C.zoom,Q.updateProjectionMatrix(),C=null}n.dispatchEvent({type:"sessionend"})}this.setFramebufferScaleFactor=function(Q){r=Q,n.isPresenting===!0&&Nt("WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function(Q){o=Q,n.isPresenting===!0&&Nt("WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return c||a},this.setReferenceSpace=function(Q){c=Q},this.getBaseLayer=function(){return d!==null?d:h},this.getBinding=function(){return f===null&&y&&(f=new XRWebGLBinding(i,e)),f},this.getFrame=function(){return g},this.getSession=function(){return i},this.setSession=async function(Q){if(i=Q,i!==null){if(M=t.getRenderTarget(),i.addEventListener("select",q),i.addEventListener("selectstart",q),i.addEventListener("selectend",q),i.addEventListener("squeeze",q),i.addEventListener("squeezestart",q),i.addEventListener("squeezeend",q),i.addEventListener("end",O),i.addEventListener("inputsourceschange",j),x.xrCompatible!==!0&&await e.makeXRCompatible(),S=t.getPixelRatio(),t.getSize(_),y&&"createProjectionLayer"in XRWebGLBinding.prototype){let yt=null,At=null,lt=null;x.depth&&(lt=x.stencil?e.DEPTH24_STENCIL8:e.DEPTH_COMPONENT24,yt=x.stencil?Kn:Hn,At=x.stencil?Li:Sn);let Rt={colorFormat:e.RGBA8,depthFormat:lt,scaleFactor:r};f=this.getBinding(),d=f.createProjectionLayer(Rt),i.updateRenderState({layers:[d]}),t.setPixelRatio(1),t.setSize(d.textureWidth,d.textureHeight,!1),v=new on(d.textureWidth,d.textureHeight,{format:wn,type:nn,depthTexture:new Yn(d.textureWidth,d.textureHeight,At,void 0,void 0,void 0,void 0,void 0,void 0,yt),stencilBuffer:x.stencil,colorSpace:t.outputColorSpace,samples:x.antialias?4:0,resolveDepthBuffer:d.ignoreDepthValues===!1,resolveStencilBuffer:d.ignoreDepthValues===!1,storeMultisampledDepthBuffer:d.ignoreDepthValues===!1,storeMultisampledStencilBuffer:d.ignoreDepthValues===!1})}else{let yt={antialias:x.antialias,alpha:!0,depth:x.depth,stencil:x.stencil,framebufferScaleFactor:r};h=new XRWebGLLayer(i,e,yt),i.updateRenderState({baseLayer:h}),t.setPixelRatio(1),t.setSize(h.framebufferWidth,h.framebufferHeight,!1),v=new on(h.framebufferWidth,h.framebufferHeight,{format:wn,type:nn,colorSpace:t.outputColorSpace,stencilBuffer:x.stencil,resolveDepthBuffer:h.ignoreDepthValues===!1,resolveStencilBuffer:h.ignoreDepthValues===!1,storeMultisampledDepthBuffer:h.ignoreDepthValues===!1,storeMultisampledStencilBuffer:h.ignoreDepthValues===!1})}v.isXRRenderTarget=!0,this.setFoveation(l),c=null,a=await i.requestReferenceSpace(o),wt.setContext(i),wt.start(),n.isPresenting=!0,n.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(i!==null)return i.environmentBlendMode},this.getDepthTexture=function(){return p.getDepthTexture()};function j(Q){for(let ct=0;ct<Q.removed.length;ct++){let yt=Q.removed[ct],At=w.indexOf(yt);At>=0&&(w[At]=null,T[At].disconnect(yt))}for(let ct=0;ct<Q.added.length;ct++){let yt=Q.added[ct],At=w.indexOf(yt);if(At===-1){for(let Rt=0;Rt<T.length;Rt++)if(Rt>=w.length){w.push(yt),At=Rt;break}else if(w[Rt]===null){w[Rt]=yt,At=Rt;break}if(At===-1)break}let lt=T[At];lt&&lt.connect(yt)}}function H(Q,ct){ct===null?Q.matrixWorld.copy(Q.matrix):Q.matrixWorld.multiplyMatrices(ct.matrixWorld,Q.matrix),Q.matrixWorldInverse.copy(Q.matrixWorld).invert()}this.updateCamera=function(Q){if(i===null)return;let ct=Q.near,yt=Q.far;p.texture!==null&&(p.depthNear>0&&(ct=p.depthNear),p.depthFar>0&&(yt=p.depthFar)),B.near=I.near=R.near=ct,B.far=I.far=R.far=yt,(P!==B.near||k!==B.far)&&(i.updateRenderState({depthNear:B.near,depthFar:B.far}),P=B.near,k=B.far),B.layers.mask=Q.layers.mask|6,R.layers.mask=B.layers.mask&-5,I.layers.mask=B.layers.mask&-3;let At=Q.parent,lt=B.cameras;H(B,At);for(let Rt=0;Rt<lt.length;Rt++)H(lt[Rt],At);B.projectionMatrix.copy(R.projectionMatrix),B.projectionMatrixInverse.copy(R.projectionMatrixInverse),C===null&&Q.isPerspectiveCamera&&(C={camera:Q,fov:Q.fov,zoom:Q.zoom}),$(Q,B,At)};function $(Q,ct,yt){yt===null?Q.matrix.copy(ct.matrixWorld):(Q.matrix.copy(yt.matrixWorld),Q.matrix.invert(),Q.matrix.multiply(ct.matrixWorld)),Q.matrix.decompose(Q.position,Q.quaternion,Q.scale),Q.updateMatrixWorld(!0),Q.projectionMatrix.copy(ct.projectionMatrix),Q.projectionMatrixInverse.copy(ct.projectionMatrixInverse),Q.isPerspectiveCamera&&(Q.fov=Ps*2*Math.atan(1/Q.projectionMatrix.elements[5]),Q.zoom=1)}this.getCamera=function(){return B},this.getFoveation=function(){if(!(d===null&&h===null))return l},this.setFoveation=function(Q){l=Q,d!==null&&(d.fixedFoveation=Q),h!==null&&h.fixedFoveation!==void 0&&(h.fixedFoveation=Q)},this.hasDepthSensing=function(){return p.texture!==null},this.getDepthSensingMesh=function(){return p.getMesh(B)},this.getCameraTexture=function(Q){return m[Q]};let tt=null;function mt(Q,ct){if(u=ct.getViewerPose(c||a),g=ct,u!==null){let yt=u.views;h!==null&&(t.setRenderTargetFramebuffer(v,h.framebuffer),t.setRenderTarget(v));let At=!1;yt.length!==B.cameras.length&&(B.cameras.length=0,At=!0);for(let Ct=0;Ct<yt.length;Ct++){let $t=yt[Ct],Jt=null;if(h!==null)Jt=h.getViewport($t);else{let It=f.getViewSubImage(d,$t);Jt=It.viewport,Ct===0&&(t.setRenderTargetTextures(v,It.colorTexture,It.depthStencilTexture),t.setRenderTarget(v))}let kt=D[Ct];kt===void 0&&(kt=new ze,kt.layers.enable(Ct),kt.viewport=new ge,D[Ct]=kt),kt.matrix.fromArray($t.transform.matrix),kt.matrix.decompose(kt.position,kt.quaternion,kt.scale),kt.projectionMatrix.fromArray($t.projectionMatrix),kt.projectionMatrixInverse.copy(kt.projectionMatrix).invert(),kt.viewport.set(Jt.x,Jt.y,Jt.width,Jt.height),Ct===0&&(B.matrix.copy(kt.matrix),B.matrix.decompose(B.position,B.quaternion,B.scale)),At===!0&&B.cameras.push(kt)}let lt=i.enabledFeatures;if(lt&&lt.includes("depth-sensing")&&i.depthUsage=="gpu-optimized"&&y){f=n.getBinding();let Ct=f.getDepthInformation(yt[0]);Ct&&Ct.isValid&&Ct.texture&&p.init(Ct,i.renderState)}if(lt&&lt.includes("camera-access")&&y){t.state.unbindTexture(),f=n.getBinding();for(let Ct=0;Ct<yt.length;Ct++){let $t=yt[Ct].camera;if($t){let Jt=m[$t];Jt||(Jt=new Gs,m[$t]=Jt);let kt=f.getCameraImage($t);Jt.sourceTexture=kt}}}}for(let yt=0;yt<T.length;yt++){let At=w[yt],lt=T[yt];At!==null&&lt!==void 0&&lt.update(At,ct,c||a)}tt&&tt(Q,ct),ct.detectedPlanes&&n.dispatchEvent({type:"planesdetected",data:ct}),g=null}let wt=new eu;wt.setAnimationLoop(mt),this.setAnimationLoop=function(Q){tt=Q},this.dispose=function(){}}},ug=new ne,uu=new Bt;uu.set(-1,0,0,0,1,0,0,0,1);function dg(s,t){function e(p,m){p.matrixAutoUpdate===!0&&p.updateMatrix(),m.value.copy(p.matrix)}function n(p,m){m.color.getRGB(p.fogColor.value,Fl(s)),m.isFog?(p.fogNear.value=m.near,p.fogFar.value=m.far):m.isFogExp2&&(p.fogDensity.value=m.density)}function i(p,m,x,M,v){m.isNodeMaterial?m.uniformsNeedUpdate=!1:m.isMeshBasicMaterial?r(p,m):m.isMeshLambertMaterial?(r(p,m),m.envMap&&(p.envMapIntensity.value=m.envMapIntensity)):m.isMeshToonMaterial?(r(p,m),f(p,m)):m.isMeshPhongMaterial?(r(p,m),u(p,m),m.envMap&&(p.envMapIntensity.value=m.envMapIntensity)):m.isMeshStandardMaterial?(r(p,m),d(p,m),m.isMeshPhysicalMaterial&&h(p,m,v)):m.isMeshMatcapMaterial?(r(p,m),g(p,m)):m.isMeshDepthMaterial?r(p,m):m.isMeshDistanceMaterial?(r(p,m),y(p,m)):m.isMeshNormalMaterial?r(p,m):m.isLineBasicMaterial?(a(p,m),m.isLineDashedMaterial&&o(p,m)):m.isPointsMaterial?l(p,m,x,M):m.isSpriteMaterial?c(p,m):m.isShadowMaterial?(p.color.value.copy(m.color),p.opacity.value=m.opacity):m.isShaderMaterial&&(m.uniformsNeedUpdate=!1)}function r(p,m){p.opacity.value=m.opacity,m.color&&p.diffuse.value.copy(m.color),m.emissive&&p.emissive.value.copy(m.emissive).multiplyScalar(m.emissiveIntensity),m.map&&(p.map.value=m.map,e(m.map,p.mapTransform)),m.alphaMap&&(p.alphaMap.value=m.alphaMap,e(m.alphaMap,p.alphaMapTransform)),m.bumpMap&&(p.bumpMap.value=m.bumpMap,e(m.bumpMap,p.bumpMapTransform),p.bumpScale.value=m.bumpScale,m.side===He&&(p.bumpScale.value*=-1)),m.normalMap&&(p.normalMap.value=m.normalMap,e(m.normalMap,p.normalMapTransform),p.normalScale.value.copy(m.normalScale),m.side===He&&p.normalScale.value.negate()),m.displacementMap&&(p.displacementMap.value=m.displacementMap,e(m.displacementMap,p.displacementMapTransform),p.displacementScale.value=m.displacementScale,p.displacementBias.value=m.displacementBias),m.emissiveMap&&(p.emissiveMap.value=m.emissiveMap,e(m.emissiveMap,p.emissiveMapTransform)),m.specularMap&&(p.specularMap.value=m.specularMap,e(m.specularMap,p.specularMapTransform)),m.alphaTest>0&&(p.alphaTest.value=m.alphaTest);let x=t.get(m),M=x.envMap,v=x.envMapRotation;M&&(p.envMap.value=M,p.envMapRotation.value.setFromMatrix4(ug.makeRotationFromEuler(v)).transpose(),M.isCubeTexture&&M.isRenderTargetTexture===!1&&p.envMapRotation.value.premultiply(uu),p.reflectivity.value=m.reflectivity,p.ior.value=m.ior,p.refractionRatio.value=m.refractionRatio),m.lightMap&&(p.lightMap.value=m.lightMap,p.lightMapIntensity.value=m.lightMapIntensity,e(m.lightMap,p.lightMapTransform)),m.aoMap&&(p.aoMap.value=m.aoMap,p.aoMapIntensity.value=m.aoMapIntensity,e(m.aoMap,p.aoMapTransform))}function a(p,m){p.diffuse.value.copy(m.color),p.opacity.value=m.opacity,m.map&&(p.map.value=m.map,e(m.map,p.mapTransform))}function o(p,m){p.dashSize.value=m.dashSize,p.totalSize.value=m.dashSize+m.gapSize,p.scale.value=m.scale}function l(p,m,x,M){p.diffuse.value.copy(m.color),p.opacity.value=m.opacity,p.size.value=m.size*x,p.scale.value=M*.5,m.map&&(p.map.value=m.map,e(m.map,p.uvTransform)),m.alphaMap&&(p.alphaMap.value=m.alphaMap,e(m.alphaMap,p.alphaMapTransform)),m.alphaTest>0&&(p.alphaTest.value=m.alphaTest)}function c(p,m){p.diffuse.value.copy(m.color),p.opacity.value=m.opacity,p.rotation.value=m.rotation,m.map&&(p.map.value=m.map,e(m.map,p.mapTransform)),m.alphaMap&&(p.alphaMap.value=m.alphaMap,e(m.alphaMap,p.alphaMapTransform)),m.alphaTest>0&&(p.alphaTest.value=m.alphaTest)}function u(p,m){p.specular.value.copy(m.specular),p.shininess.value=Math.max(m.shininess,1e-4)}function f(p,m){m.gradientMap&&(p.gradientMap.value=m.gradientMap)}function d(p,m){p.metalness.value=m.metalness,m.metalnessMap&&(p.metalnessMap.value=m.metalnessMap,e(m.metalnessMap,p.metalnessMapTransform)),p.roughness.value=m.roughness,m.roughnessMap&&(p.roughnessMap.value=m.roughnessMap,e(m.roughnessMap,p.roughnessMapTransform)),m.envMap&&(p.envMapIntensity.value=m.envMapIntensity)}function h(p,m,x){p.ior.value=m.ior,m.diffuseRoughness>0&&(p.diffuseRoughness.value=m.diffuseRoughness,m.diffuseRoughnessMap&&(p.diffuseRoughnessMap.value=m.diffuseRoughnessMap,e(m.diffuseRoughnessMap,p.diffuseRoughnessMapTransform))),m.sheen>0&&(p.sheenColor.value.copy(m.sheenColor).multiplyScalar(m.sheen),p.sheenRoughness.value=m.sheenRoughness,m.sheenColorMap&&(p.sheenColorMap.value=m.sheenColorMap,e(m.sheenColorMap,p.sheenColorMapTransform)),m.sheenRoughnessMap&&(p.sheenRoughnessMap.value=m.sheenRoughnessMap,e(m.sheenRoughnessMap,p.sheenRoughnessMapTransform))),m.clearcoat>0&&(p.clearcoat.value=m.clearcoat,p.clearcoatRoughness.value=m.clearcoatRoughness,m.clearcoatMap&&(p.clearcoatMap.value=m.clearcoatMap,e(m.clearcoatMap,p.clearcoatMapTransform)),m.clearcoatRoughnessMap&&(p.clearcoatRoughnessMap.value=m.clearcoatRoughnessMap,e(m.clearcoatRoughnessMap,p.clearcoatRoughnessMapTransform)),m.clearcoatNormalMap&&(p.clearcoatNormalMap.value=m.clearcoatNormalMap,e(m.clearcoatNormalMap,p.clearcoatNormalMapTransform),p.clearcoatNormalScale.value.copy(m.clearcoatNormalScale),m.side===He&&p.clearcoatNormalScale.value.negate())),m.dispersion>0&&(p.dispersion.value=m.dispersion),m.retroreflectivity>0&&(p.retroreflectivity.value=m.retroreflectivity),m.iridescence>0&&(p.iridescence.value=m.iridescence,p.iridescenceIOR.value=m.iridescenceIOR,p.iridescenceThicknessMinimum.value=m.iridescenceThicknessMinimum,p.iridescenceThicknessMaximum.value=m.iridescenceThicknessMaximum,m.iridescenceMap&&(p.iridescenceMap.value=m.iridescenceMap,e(m.iridescenceMap,p.iridescenceMapTransform)),m.iridescenceThicknessMap&&(p.iridescenceThicknessMap.value=m.iridescenceThicknessMap,e(m.iridescenceThicknessMap,p.iridescenceThicknessMapTransform))),m.transmission>0&&(p.transmission.value=m.transmission,p.transmissionSamplerMap.value=x.texture,p.transmissionSamplerSize.value.set(x.width,x.height),m.transmissionMap&&(p.transmissionMap.value=m.transmissionMap,e(m.transmissionMap,p.transmissionMapTransform)),p.thickness.value=m.thickness,m.thicknessMap&&(p.thicknessMap.value=m.thicknessMap,e(m.thicknessMap,p.thicknessMapTransform)),p.attenuationDistance.value=m.attenuationDistance,p.attenuationColor.value.copy(m.attenuationColor)),m.anisotropy>0&&(p.anisotropyVector.value.set(m.anisotropy*Math.cos(m.anisotropyRotation),m.anisotropy*Math.sin(m.anisotropyRotation)),m.anisotropyMap&&(p.anisotropyMap.value=m.anisotropyMap,e(m.anisotropyMap,p.anisotropyMapTransform))),p.specularIntensity.value=m.specularIntensity,p.specularColor.value.copy(m.specularColor),m.specularColorMap&&(p.specularColorMap.value=m.specularColorMap,e(m.specularColorMap,p.specularColorMapTransform)),m.specularIntensityMap&&(p.specularIntensityMap.value=m.specularIntensityMap,e(m.specularIntensityMap,p.specularIntensityMapTransform))}function g(p,m){m.matcap&&(p.matcap.value=m.matcap)}function y(p,m){let x=t.get(m).light;p.referencePosition.value.setFromMatrixPosition(x.matrixWorld),p.nearDistance.value=x.shadow.camera.near,p.farDistance.value=x.shadow.camera.far}return{refreshFogUniforms:n,refreshMaterialUniforms:i}}function fg(s,t,e,n){let i={},r={};function a(x,M){let v=M.program;n.uniformBlockBinding(x,v,i[x.id])}function o(x,M){let v=i[x.id];v===void 0&&(g(x),v=l(x),i[x.id]=v,x.addEventListener("dispose",p));let T=M.program;n.updateUBOMapping(x,T);let w=t.render.frame;r[x.id]!==w&&(c(x),r[x.id]=w)}function l(x){let M=s.createBuffer(),v=x.__size,T=x.usage;return s.bindBuffer(s.UNIFORM_BUFFER,M),s.bufferData(s.UNIFORM_BUFFER,v,T),s.bindBuffer(s.UNIFORM_BUFFER,null),M}function c(x){let M=i[x.id],v=x.uniforms,T=x.__cache;s.bindBuffer(s.UNIFORM_BUFFER,M);for(let w=0,_=v.length;w<_;w++){let S=v[w];if(Array.isArray(S))for(let C=0,R=S.length;C<R;C++)u(S[C],w,C,T);else u(S,w,0,T)}s.bindBuffer(s.UNIFORM_BUFFER,null)}function u(x,M,v,T){if(d(x,M,v,T)===!0){let w=x.__offset,_=x.value;if(Array.isArray(_)){let S=0;for(let C=0;C<_.length;C++){let R=_[C],I=y(R,!0);f(R,x.__data,S),S+=I.storage/Float32Array.BYTES_PER_ELEMENT}}else f(_,x.__data,0);s.bufferSubData(s.UNIFORM_BUFFER,w,x.__data)}}function f(x,M,v){typeof x=="number"||typeof x=="boolean"?M[v]=x:x.isMatrix3?(M[v]=x.elements[0],M[v+1]=x.elements[1],M[v+2]=x.elements[2],M[v+3]=0,M[v+4]=x.elements[3],M[v+5]=x.elements[4],M[v+6]=x.elements[5],M[v+7]=0,M[v+8]=x.elements[6],M[v+9]=x.elements[7],M[v+10]=x.elements[8],M[v+11]=0):ArrayBuffer.isView(x)?M.set(x.subarray(0,M.length-v),v):x.toArray(M,v)}function d(x,M,v,T){let w=x.value,_=M+"_"+v;if(Array.isArray(w)){T[_]===void 0&&(T[_]=[]);let S=T[_],C=!1;for(let R=0;R<w.length;R++)h(w[R],S,R)===!0&&(C=!0);return C}return h(w,T,_)}function h(x,M,v){if(M[v]===void 0)return typeof x=="number"||typeof x=="boolean"?M[v]=x:ArrayBuffer.isView(x)?M[v]=x.slice():M[v]=x.clone(),!0;{let T=M[v];if(typeof x=="number"||typeof x=="boolean"){if(T!==x)return M[v]=x,!0}else{if(ArrayBuffer.isView(x))return!0;if(T.equals(x)===!1)return T.copy(x),!0}}return!1}function g(x){let M=x.uniforms,v=0,T=16;for(let _=0,S=M.length;_<S;_++){let C=Array.isArray(M[_])?M[_]:[M[_]];for(let R=0,I=C.length;R<I;R++){let D=C[R],B=Array.isArray(D.value)?D.value:[D.value],P=Array.isArray(M[_])||Array.isArray(D.value),k=v;for(let O=0,j=B.length;O<j;O++){let H=B[O],$=y(H,P),tt=v%T,mt=tt%$.boundary,wt=tt+mt;v+=mt,wt!==0&&T-wt<$.storage&&(v+=T-wt),O===0&&(k=v),v+=$.storage}let q=D.type==="int"?Int32Array:D.type==="uint"?Uint32Array:Float32Array;D.__data=new q((v-k)/Float32Array.BYTES_PER_ELEMENT),D.__offset=k}}let w=v%T;return w>0&&(v+=T-w),x.__size=v,x.__cache={},this}function y(x,M){let v={boundary:0,storage:0};return typeof x=="number"||typeof x=="boolean"?(v.boundary=4,v.storage=4):x.isVector2?(v.boundary=8,v.storage=8):x.isVector3||x.isColor?(v.boundary=16,v.storage=12):x.isVector4?(v.boundary=16,v.storage=16):x.isMatrix3?(v.boundary=16,v.storage=48):x.isMatrix4?(v.boundary=16,v.storage=64):x.isTexture?Nt("WebGLRenderer: Texture samplers can not be part of an uniforms group."):ArrayBuffer.isView(x)?(v.boundary=16,v.storage=x.byteLength):Nt("WebGLRenderer: Unsupported uniform value type.",x),M===!0&&(v.boundary=16,v.storage=Math.ceil(v.storage/16)*16),v}function p(x){let M=x.target;M.removeEventListener("dispose",p),s.deleteBuffer(i[M.id]),delete i[M.id],delete r[M.id]}function m(){for(let x in i)s.deleteBuffer(i[x]);i={},r={}}return{bind:a,update:o,dispose:m}}var pg=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]),Dn=null;function mg(){return Dn===null&&(Dn=new Os(pg,16,16,hi,bn),Dn.name="DFG_LUT",Dn.minFilter=Qe,Dn.magFilter=Qe,Dn.wrapS=en,Dn.wrapT=en,Dn.generateMipmaps=!1,Dn.needsUpdate=!0),Dn}var lo=class{constructor(t={}){let{canvas:e=Eh(),context:n=null,depth:i=!0,stencil:r=!1,alpha:a=!1,antialias:o=!1,premultipliedAlpha:l=!0,preserveDrawingBuffer:c=!1,powerPreference:u="default",failIfMajorPerformanceCaveat:f=!1,reversedDepthBuffer:d=!1,outputBufferType:h=nn}=t;this.isWebGLRenderer=!0;let g;if(n!==null){if(typeof WebGLRenderingContext<"u"&&n instanceof WebGLRenderingContext)throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");g=n.getContextAttributes().alpha}else g=a;let y=h,p=new Set([Ea,Ta,wa]),m=new Set([nn,Sn,us,Li,Ma,Sa]),x=new Uint32Array(4),M=new Int32Array(4),v={textures:[],min:[],max:[],resolution:[]},T=null,w=null,_=[],S=[],C=null;this.domElement=e,this.debug={checkShaderErrors:!0,diagnostics:{keywords:!1},onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=Ln,this.toneMappingExposure=1,this.transmissionResolutionScale=1;let R=this,I=!1,D=null,B=null,P=null,k=null;this._outputColorSpace=be;let q=0,O=0,j=null,H=-1,$=null,tt=new ge,mt=new ge,wt=null,Q=new vt(0),ct=0,yt=e.width,At=e.height,lt=1,Rt=null,te=null,Ct=new ge(0,0,yt,At),$t=new ge(0,0,yt,At),Jt=!1,kt=new ri,It=new ta,Qt=!1,ie=!1,qt=new ne,Se=new U,ue=new ge,Be={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},Ve=!1;function $e(){return j===null?lt:1}let F=n;function tn(E,N){return e.getContext(E,N)}let de,oe,ut,_e,Lt,Ut,A,b,z,st,W,nt,it,K,J,ot,L,Z,Y,at,et,ht,Tt;try{let E={alpha:!0,depth:i,stencil:r,antialias:o,premultipliedAlpha:l,preserveDrawingBuffer:c,powerPreference:u,failIfMajorPerformanceCaveat:f};if("setAttribute"in e&&e.setAttribute("data-engine",`three.js r${"187"}`),e.addEventListener("webglcontextlost",Pt,!1),e.addEventListener("webglcontextrestored",Ht,!1),e.addEventListener("webglcontextcreationerror",gt,!1),F===null){let N="webgl2";if(F=tn(N,E),F===null)throw tn(N)?new Error("THREE.WebGLRenderer: Error creating WebGL context with your selected attributes."):new Error("THREE.WebGLRenderer: Error creating WebGL context.")}Gt()}catch(E){throw e.removeEventListener("webglcontextlost",Pt,!1),e.removeEventListener("webglcontextrestored",Ht,!1),e.removeEventListener("webglcontextcreationerror",gt,!1),Ot("WebGLRenderer: "+E.message),E}function Gt(){de=new Em(F),de.init(),et=new lg(F,de),oe=new mm(F,de,t,et),ut=new ag(F,de),oe.reversedDepthBuffer&&d&&ut.buffers.depth.setReversed(!0),B=F.createFramebuffer(),P=F.createFramebuffer(),k=F.createFramebuffer(),_e=new Cm(F),Lt=new X0,Ut=new og(F,de,ut,Lt,oe,et,_e),A=new Tm(R),b=new Pd(F),ht=new fm(F,b),z=new Am(F,b,_e,ht),st=new Im(F,z,b,ht,_e),Z=new Pm(F,oe,Ut),J=new gm(Lt),W=new q0(R,A,de,oe,ht,J),nt=new dg(R,Lt),it=new K0,K=new tg(de),L=new dm(R,A,ut,st,g,l),ot=new rg(R,st,oe),Tt=new fg(F,_e,oe,ut),Y=new pm(F,de,_e),at=new Rm(F,de,_e),_e.programs=W.programs,R.capabilities=oe,R.extensions=de,R.properties=Lt,R.renderLists=it,R.shadowMap=ot,R.state=ut,R.info=_e}y!==nn&&(C=new Dm(y,e.width,e.height,o,i,r));let rt=new jl(R,F);this.xr=rt,this.getContext=function(){return F},this.getContextAttributes=function(){return F.getContextAttributes()},this.forceContextLoss=function(){let E=de.get("WEBGL_lose_context");E&&E.loseContext()},this.forceContextRestore=function(){let E=de.get("WEBGL_lose_context");E&&E.restoreContext()},this.getPixelRatio=function(){return lt},this.setPixelRatio=function(E){E!==void 0&&(lt=E,this.setSize(yt,At,!1))},this.getSize=function(E){return E.set(yt,At)},this.setSize=function(E,N,X=!0){if(rt.isPresenting){Nt("WebGLRenderer: Can't change size while VR device is presenting.");return}yt=E,At=N,e.width=Math.floor(E*lt),e.height=Math.floor(N*lt),X===!0&&(e.style.width=E+"px",e.style.height=N+"px"),C!==null&&C.setSize(e.width,e.height),this.setViewport(0,0,E,N)},this.getDrawingBufferSize=function(E){return E.set(yt*lt,At*lt).floor()},this.setDrawingBufferSize=function(E,N,X){yt=E,At=N,lt=X,e.width=Math.floor(E*X),e.height=Math.floor(N*X),this.setViewport(0,0,E,N)},this.setEffects=function(E){if(y===nn){Ot("WebGLRenderer: setEffects() requires outputBufferType set to HalfFloatType or FloatType.");return}if(E){for(let N=0;N<E.length;N++)if(E[N].isOutputPass===!0){Nt("WebGLRenderer: OutputPass is not needed in setEffects(). Tone mapping and color space conversion are applied automatically.");break}}C.setEffects(E||[])},this.getCurrentViewport=function(E){return E.copy(tt)},this.getViewport=function(E){return E.copy(Ct)},this.setViewport=function(E,N,X,G){E.isVector4?Ct.set(E.x,E.y,E.z,E.w):Ct.set(E,N,X,G),ut.viewport(tt.copy(Ct).multiplyScalar($e()).round())},this.getScissor=function(E){return E.copy($t)},this.setScissor=function(E,N,X,G){E.isVector4?$t.set(E.x,E.y,E.z,E.w):$t.set(E,N,X,G),ut.scissor(mt.copy($t).multiplyScalar($e()).round())},this.getScissorTest=function(){return Jt},this.setScissorTest=function(E){ut.setScissorTest(Jt=E)},this.setOpaqueSort=function(E){Rt=E},this.setTransparentSort=function(E){te=E},this.getClearColor=function(E){return E.copy(L.getClearColor())},this.setClearColor=function(){L.setClearColor(...arguments)},this.getClearAlpha=function(){return L.getClearAlpha()},this.setClearAlpha=function(){L.setClearAlpha(...arguments)},this.clear=function(E=!0,N=!0,X=!0){let G=0;if(E){let V=!1;if(j!==null){let ft=j.texture.format;V=p.has(ft)}if(V){let ft=j.texture.type,Mt=m.has(ft),dt=L.getClearColor(),_t=L.getClearAlpha(),Et=dt.r,zt=dt.g,Xt=dt.b;Mt?(x[0]=Et,x[1]=zt,x[2]=Xt,x[3]=_t,F.clearBufferuiv(F.COLOR,0,x)):(M[0]=Et,M[1]=zt,M[2]=Xt,M[3]=_t,F.clearBufferiv(F.COLOR,0,M))}else G|=F.COLOR_BUFFER_BIT}N&&(G|=F.DEPTH_BUFFER_BIT,this.state.buffers.depth.setMask(!0)),X&&(G|=F.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),G!==0&&F.clear(G)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.setNodesHandler=function(E){E.setRenderer(this),D=E},this.dispose=function(){e.removeEventListener("webglcontextlost",Pt,!1),e.removeEventListener("webglcontextrestored",Ht,!1),e.removeEventListener("webglcontextcreationerror",gt,!1),L.dispose(),it.dispose(),K.dispose(),Ut.dispose(),Lt.dispose(),A.dispose(),st.dispose(),z.dispose(),ht.dispose(),Tt.dispose(),W.dispose(),rt.dispose(),rt.removeEventListener("sessionstart",hc),rt.removeEventListener("sessionend",uc),di.stop()};function Pt(E){E.preventDefault(),Dl("WebGLRenderer: Context Lost."),I=!0}function Ht(){Dl("WebGLRenderer: Context Restored."),I=!1;let E=_e.autoReset,N=ot.enabled,X=ot.autoUpdate,G=ot.needsUpdate,V=ot.type;Gt(),_e.autoReset=E,ot.enabled=N,ot.autoUpdate=X,ot.needsUpdate=G,ot.type=V}function gt(E){Ot("WebGLRenderer: A WebGL context could not be created. Reason: ",E.statusMessage)}function le(E){let N=E.target;N.removeEventListener("dispose",le),Le(N)}function Le(E){Jn(E),Lt.remove(E)}function Jn(E){let N=Lt.get(E).programs;N!==void 0&&(N.forEach(function(X){W.releaseProgram(X)}),E.isShaderMaterial&&W.releaseShaderCache(E))}this.renderBufferDirect=function(E,N,X,G,V,ft){N===null&&(N=Be);let Mt=V.isMesh&&V.matrixWorld.determinantAffine()<0,dt=Hu(E,N,X,G,V);ut.setMaterial(G,Mt);let _t=X.index,Et=1;if(G.wireframe===!0){if(_t=z.getWireframeAttribute(X),_t===void 0)return;Et=2}let zt=X.drawRange,Xt=X.attributes.position,St=zt.start*Et,Yt=(zt.start+zt.count)*Et;ft!==null&&(St=Math.max(St,ft.start*Et),Yt=Math.min(Yt,(ft.start+ft.count)*Et)),_t!==null?(St=Math.max(St,0),Yt=Math.min(Yt,_t.count)):Xt!=null&&(St=Math.max(St,0),Yt=Math.min(Yt,Xt.count));let we=Yt-St;if(we<0||we===1/0)return;ht.setup(V,G,dt,X,_t);let fe,ce=Y;if(_t!==null&&(fe=b.get(_t),ce=at,ce.setIndex(fe)),V.isMesh)G.wireframe===!0?(ut.setLineWidth(G.wireframeLinewidth*$e()),ce.setMode(F.LINES)):ce.setMode(F.TRIANGLES);else if(V.isLine){let We=G.linewidth;We===void 0&&(We=1),ut.setLineWidth(We*$e()),V.isLineSegments?ce.setMode(F.LINES):V.isLineLoop?ce.setMode(F.LINE_LOOP):ce.setMode(F.LINE_STRIP)}else V.isPoints?ce.setMode(F.POINTS):V.isSprite&&ce.setMode(F.TRIANGLES);if(V.isBatchedMesh)if(de.get("WEBGL_multi_draw"))ce.renderMultiDraw(V._multiDrawStarts,V._multiDrawCounts,V._multiDrawCount);else{let We=V._multiDrawStarts,bt=V._multiDrawCounts,Je=V._multiDrawCount,se=_t?b.get(_t).bytesPerElement:1,fi=Lt.get(G).currentProgram.getUniforms();for(let qe=0;qe<Je;qe++)fi.setValue(F,"_gl_DrawID",qe),ce.render(We[qe]/se,bt[qe])}else if(V.isInstancedMesh)ce.renderInstances(St,we,V.count);else if(X.isInstancedBufferGeometry){let We=X._maxInstanceCount!==void 0?X._maxInstanceCount:1/0,bt=Math.min(X.instanceCount,We);ce.renderInstances(St,we,bt)}else ce.render(St,we)};function cc(E,N,X,G){D!==null&&E.isNodeMaterial&&D.setObject(G,E),Qt===!0&&J.setState(E,X,!1),E.transparent===!0&&E.side===cn&&E.forceSinglePass===!1?(E.side=He,E.needsUpdate=!0,ys(E,N,G),E.side=ci,E.needsUpdate=!0,ys(E,N,G),E.side=cn):ys(E,N,G)}this.compile=function(E,N,X=null){X===null&&(X=E),D!==null&&D.renderStart(E,N,X),w=K.get(X),w.init(N),S.push(w),X.traverseVisible(function(V){V.isLight&&V.layers.test(N.layers)&&(w.pushLight(V),V.castShadow&&w.pushShadow(V))}),E!==X&&E.traverseVisible(function(V){V.isLight&&V.layers.test(N.layers)&&(w.pushLight(V),V.castShadow&&w.pushShadow(V))}),w.setupLights(),D!==null&&D.updateLights(w.state.lightsArray),ie=this.localClippingEnabled,Qt=J.init(this.clippingPlanes,ie),Qt===!0&&J.setGlobalState(this.clippingPlanes,N),D!==null&&ot.render(w.state.shadowsArray,X,N);let G=new Set;return E.traverse(function(V){if(!(V.isMesh||V.isPoints||V.isLine||V.isSprite))return;let ft=V.material;if(ft)if(Array.isArray(ft))for(let Mt=0;Mt<ft.length;Mt++){let dt=ft[Mt];cc(dt,X,N,V),G.add(dt)}else cc(ft,X,N,V),G.add(ft)}),w=S.pop(),D!==null&&D.renderEnd(),G},this.compileAsync=function(E,N,X=null){let G=this.compile(E,N,X);return new Promise(V=>{function ft(){if(G.forEach(function(Mt){let _t=Lt.get(Mt).currentProgram;(_t===void 0||_t.isReady())&&G.delete(Mt)}),G.size===0){V(E);return}setTimeout(ft,10)}de.get("KHR_parallel_shader_compile")!==null?ft():setTimeout(ft,10)})};let Po=null;function zu(E){Po&&Po(E)}function hc(){di.stop()}function uc(){di.start()}let di=new eu;di.setAnimationLoop(zu),typeof self<"u"&&di.setContext(self),this.setAnimationLoop=function(E){Po=E,rt.setAnimationLoop(E),E===null?di.stop():di.start()},rt.addEventListener("sessionstart",hc),rt.addEventListener("sessionend",uc),this.render=function(E,N){if(N!==void 0&&N.isCamera!==!0){Ot("WebGLRenderer.render: camera is not an instance of THREE.Camera.");return}if(I===!0)return;D!==null&&D.renderStart(E,N);let X=rt.enabled===!0&&rt.isPresenting===!0,G=C!==null&&(j===null||X)&&C.begin(R,j);if(E.matrixWorldAutoUpdate===!0&&E.updateMatrixWorld(),N.parent===null&&N.matrixWorldAutoUpdate===!0&&N.updateMatrixWorld(),rt.enabled===!0&&rt.isPresenting===!0&&(C===null||C.isCompositing()===!1)&&(rt.cameraAutoUpdate===!0&&rt.updateCamera(N),N=rt.getCamera()),E.isScene===!0&&E.onBeforeRender(R,E,N,j),w=K.get(E,S.length),w.init(N),w.state.textureUnits=Ut.getTextureUnits(),S.push(w),qt.multiplyMatrices(N.projectionMatrix,N.matrixWorldInverse),N.isArrayCamera?It.setFromArrayCamera(N):kt.setFromProjectionMatrix(qt,fn,N.reversedDepth),ie=this.localClippingEnabled,Qt=J.init(this.clippingPlanes,ie),T=it.get(E,_.length),T.init(),_.push(T),this.info.render.frame++,rt.enabled===!0&&rt.isPresenting===!0){let Mt=R.xr.getDepthSensingMesh();Mt!==null&&Io(Mt,N,-1/0,R.sortObjects)}Io(E,N,0,R.sortObjects),T.finish(),D!==null&&D.updateLights(w.state.lightsArray),R.sortObjects===!0&&T.sort(Rt,te),Ve=rt.enabled===!1||rt.isPresenting===!1||rt.hasDepthSensing()===!1,Ve&&L.addToRenderList(T,E),this.info.autoReset===!0&&this.info.reset(),Qt===!0&&J.beginShadows();let V=w.state.shadowsArray;if(ot.render(V,E,N),Qt===!0&&J.endShadows(),(G&&C.hasRenderPass())===!1){let Mt=T.opaque,dt=T.transmissive;if(w.setupLights(),N.isArrayCamera){let _t=N.cameras;if(dt.length>0)for(let Et=0,zt=_t.length;Et<zt;Et++){let Xt=_t[Et];fc(Mt,dt,E,Xt)}Ve&&L.render(E);for(let Et=0,zt=_t.length;Et<zt;Et++){let Xt=_t[Et];dc(T,E,Xt,Xt.viewport)}}else dt.length>0&&fc(Mt,dt,E,N),Ve&&L.render(E),dc(T,E,N)}j!==null&&O===0&&(Ut.updateMultisampleRenderTarget(j),Ut.updateRenderTargetMipmap(j)),G&&C.end(R),E.isScene===!0&&E.onAfterRender(R,E,N),ht.resetDefaultState(),H=-1,$=null,S.pop(),S.length>0?(w=S[S.length-1],Ut.setTextureUnits(w.state.textureUnits),Qt===!0&&J.setGlobalState(R.clippingPlanes,w.state.camera)):w=null,_.pop(),_.length>0?T=_[_.length-1]:T=null,D!==null&&D.renderEnd()};function Io(E,N,X,G){if(E.visible===!1)return;if(E.layers.test(N.layers)){if(E.isGroup)X=E.renderOrder;else if(E.isLOD)E.autoUpdate===!0&&E.update(N);else if(E.isLight)w.pushLight(E),E.castShadow&&w.pushShadow(E);else if(E.isSprite){let Mt=N.isArrayCamera?It:kt;if(!E.frustumCulled||E.intersectsFrustum(Mt)){G&&ue.setFromMatrixPosition(E.matrixWorld).applyMatrix4(qt);let dt=st.update(E),_t=E.material;_t.visible&&T.push(E,dt,_t,X,ue.z,null,N)}}else if(E.isMesh||E.isLine||E.isPoints){let Mt=N.isArrayCamera?It:kt;if(!E.frustumCulled||E.intersectsFrustum(Mt)){let dt=st.update(E),_t=E.material;if(G&&(E.boundingSphere!==void 0?(E.boundingSphere===null&&E.computeBoundingSphere(),ue.copy(E.boundingSphere.center)):(dt.boundingSphere===null&&dt.computeBoundingSphere(),ue.copy(dt.boundingSphere.center)),ue.applyMatrix4(E.matrixWorld).applyMatrix4(qt)),Array.isArray(_t)){let Et=dt.groups;for(let zt=0,Xt=Et.length;zt<Xt;zt++){let St=Et[zt],Yt=_t[St.materialIndex];Yt&&Yt.visible&&T.push(E,dt,Yt,X,ue.z,St,N)}}else _t.visible&&T.push(E,dt,_t,X,ue.z,null,N)}}}let ft=E.children;for(let Mt=0,dt=ft.length;Mt<dt;Mt++)Io(ft[Mt],N,X,G)}function dc(E,N,X,G){let{opaque:V,transmissive:ft,transparent:Mt}=E;w.setupLightsView(X),Qt===!0&&J.setGlobalState(R.clippingPlanes,X),G&&ut.viewport(tt.copy(G)),V.length>0&&mr(V,N,X),ft.length>0&&mr(ft,N,X),Mt.length>0&&mr(Mt,N,X),ut.buffers.depth.setTest(!0),ut.buffers.depth.setMask(!0),ut.buffers.color.setMask(!0),ut.setPolygonOffset(!1)}function fc(E,N,X,G){if((X.isScene===!0?X.overrideMaterial:null)!==null)return;if(w.state.transmissionRenderTarget[G.id]===void 0){let St=de.has("EXT_color_buffer_half_float")||de.has("EXT_color_buffer_float");w.state.transmissionRenderTarget[G.id]=new on(1,1,{generateMipmaps:!0,type:St?bn:nn,minFilter:hn,samples:Math.max(4,oe.samples),stencilBuffer:r,resolveDepthBuffer:!1,resolveStencilBuffer:!1,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,colorSpace:Kt.workingColorSpace})}let ft=w.state.transmissionRenderTarget[G.id],Mt=G.viewport||tt;ft.setSize(Mt.z*R.transmissionResolutionScale,Mt.w*R.transmissionResolutionScale);let dt=R.getRenderTarget(),_t=R.getActiveCubeFace(),Et=R.getActiveMipmapLevel();R.setRenderTarget(ft),R.getClearColor(Q),ct=R.getClearAlpha(),ct<1&&R.setClearColor(16777215,.5),R.clear(),Ve&&L.render(X);let zt=R.toneMapping;R.toneMapping=Ln;let Xt=G.viewport;if(G.viewport!==void 0&&(G.viewport=void 0),w.setupLightsView(G),Qt===!0&&J.setGlobalState(R.clippingPlanes,G),mr(E,X,G),Ut.updateMultisampleRenderTarget(ft),Ut.updateRenderTargetMipmap(ft),de.has("WEBGL_multisampled_render_to_texture")===!1){let St=!1;for(let Yt=0,we=N.length;Yt<we;Yt++){let fe=N[Yt],{object:ce,geometry:We,material:bt,group:Je}=fe;if(bt.side===cn&&ce.layers.test(G.layers)){let se=bt.side;bt.side=He,bt.needsUpdate=!0,pc(ce,X,G,We,bt,Je),bt.side=se,bt.needsUpdate=!0,St=!0}}St===!0&&(Ut.updateMultisampleRenderTarget(ft),Ut.updateRenderTargetMipmap(ft))}R.setRenderTarget(dt,_t,Et),R.setClearColor(Q,ct),Xt!==void 0&&(G.viewport=Xt),R.toneMapping=zt}function mr(E,N,X){let G=N.isScene===!0?N.overrideMaterial:null;for(let V=0,ft=E.length;V<ft;V++){let Mt=E[V],{object:dt,geometry:_t,group:Et}=Mt,zt=Mt.material;zt.allowOverride===!0&&G!==null&&(zt=G),dt.layers.test(X.layers)&&pc(dt,N,X,_t,zt,Et)}}function pc(E,N,X,G,V,ft){D!==null&&V.isNodeMaterial&&D.setObject(E,V),E.onBeforeRender(R,N,X,G,V,ft),E.modelViewMatrix.multiplyMatrices(X.matrixWorldInverse,E.matrixWorld),E.normalMatrix.getNormalMatrix(E.modelViewMatrix),V.onBeforeRender(R,N,X,G,E,ft),V.transparent===!0&&V.side===cn&&V.forceSinglePass===!1?(V.side=He,V.needsUpdate=!0,R.renderBufferDirect(X,N,G,V,E,ft),V.side=ci,V.needsUpdate=!0,R.renderBufferDirect(X,N,G,V,E,ft),V.side=cn):R.renderBufferDirect(X,N,G,V,E,ft),E.onAfterRender(R,N,X,G,V,ft)}function mc(E){let N=0;for(let X of E)X.texture!==null&&N++;return N}function ys(E,N,X){N.isScene!==!0&&(N=Be);let G=Lt.get(E),V=w.state.lights,ft=w.state.shadowsArray,Mt=V.state.version,dt=W.getParameters(E,V.state,ft,N,X,w.state.lightProbeGridArray),_t=W.getProgramCacheKey(dt),Et=G.programs;G.environment=E.isMeshStandardMaterial||E.isMeshLambertMaterial||E.isMeshPhongMaterial?N.environment:null,G.fog=N.fog;let zt=E.isMeshStandardMaterial||E.isMeshLambertMaterial&&!E.envMap||E.isMeshPhongMaterial&&!E.envMap;G.envMap=A.get(E.envMap||G.environment,zt),G.envMapRotation=G.environment!==null&&E.envMap===null?N.environmentRotation:E.envMapRotation,Et===void 0&&(E.addEventListener("dispose",le),Et=new Map,G.programs=Et,G.programVariants=new Map);let Xt=Et.get(_t);if(Xt!==void 0){if(G.currentProgram===Xt&&G.lightsStateVersion===Mt)return xc(E,dt),Xt}else dt.uniforms=W.getUniforms(E),D!==null&&E.isNodeMaterial&&D.build(E,X,dt),E.onBeforeCompile(dt,R),Xt=W.acquireProgram(dt,_t),Et.set(_t,Xt),G.uniforms=dt.uniforms;let St=G.uniforms;return(!E.isShaderMaterial&&!E.isRawShaderMaterial||E.clipping===!0)&&(St.clippingPlanes=J.uniform),xc(E,dt),G.needsLights=Wu(E),G.lightsStateVersion=Mt,G.needsLights&&(St.ambientLightColor.value=V.state.ambient,St.lightProbe.value=V.state.probe,St.sunLights.value=V.state.sun,St.sunLightShadows.value=V.state.sunShadow,St.directionalLights.value=V.state.directional,St.directionalLightShadows.value=V.state.directionalShadow,St.spotLights.value=V.state.spot,St.spotLightShadows.value=V.state.spotShadow,St.rectAreaLights.value=V.state.rectArea,St.ltc_1.value=V.state.rectAreaLTC1,St.ltc_2.value=V.state.rectAreaLTC2,St.pointLights.value=V.state.point,St.pointLightShadows.value=V.state.pointShadow,St.hemisphereLights.value=V.state.hemi,St.sunShadowMatrix.value=V.state.sunShadowMatrix,St.sunShadowCascade.value=V.state.sunShadowCascade,St.directionalShadowMatrix.value=V.state.directionalShadowMatrix,St.spotLightMatrix.value=V.state.spotLightMatrix,St.spotLightMap.value=V.state.spotLightMap,St.pointShadowMatrix.value=V.state.pointShadowMatrix),G.numLightProbeGrids=mc(w.state.lightProbeGridArray),G.currentProgram=Xt,G.uniformsList=null,Xt}function Gu(E,N,X,G,V){let ft=Lt.get(E),Mt=ft.currentProgram.id+","+G+","+V,dt=ft.programVariants.get(Mt);return dt===void 0?(dt=ys(E,N,X),ft.programVariants.set(Mt,dt)):(ft.currentProgram=dt,ft.uniformsList=null,ft.outputColorSpace=G,ft.toneMapping=V),dt}function gc(E){if(E.uniformsList===null){let N=E.currentProgram.getUniforms();E.uniformsList=ds.seqWithValue(N.seq,E.uniforms)}return E.uniformsList}function xc(E,N){let X=Lt.get(E);X.outputColorSpace=N.outputColorSpace,X.batching=N.batching,X.batchingColor=N.batchingColor,X.instancing=N.instancing,X.instancingColor=N.instancingColor,X.instancingMorph=N.instancingMorph,X.skinning=N.skinning,X.morphTargets=N.morphTargets,X.morphNormals=N.morphNormals,X.morphColors=N.morphColors,X.morphTargetsCount=N.morphTargetsCount,X.numClippingPlanes=N.numClippingPlanes,X.numIntersection=N.numClipIntersection,X.vertexAlphas=N.vertexAlphas,X.vertexTangents=N.vertexTangents,X.toneMapping=N.toneMapping}function Hu(E,N,X,G,V){N.isScene!==!0&&(N=Be),Ut.resetTextureUnits();let ft=N.fog,Mt=G.isMeshStandardMaterial||G.isMeshLambertMaterial||G.isMeshPhongMaterial?N.environment:null,dt=j===null?R.outputColorSpace:j.isXRRenderTarget===!0?j.texture.colorSpace:Kt.workingColorSpace,_t=G.isMeshStandardMaterial||G.isMeshLambertMaterial&&!G.envMap||G.isMeshPhongMaterial&&!G.envMap,Et=A.get(G.envMap||Mt,_t),zt=G.vertexColors===!0&&!!X.attributes.color&&X.attributes.color.itemSize===4,Xt=!!X.attributes.tangent&&(!!G.normalMap||G.anisotropy>0),St=!!X.morphAttributes.position,Yt=!!X.morphAttributes.normal,we=!!X.morphAttributes.color,fe=Ln;G.toneMapped&&(j===null||j.isXRRenderTarget===!0)&&(fe=R.toneMapping);let ce=X.morphAttributes.position||X.morphAttributes.normal||X.morphAttributes.color,We=ce!==void 0?ce.length:0,bt=Lt.get(G),Je=w.state.lights;if(Qt===!0&&(ie===!0||E!==$)){let ye=E===$&&G.id===H;J.setState(G,E,ye)}let se=!1,fi=!1;G.version===bt.__version?bt.needsLights&&bt.lightsStateVersion!==Je.state.version||V.isBatchedMesh&&bt.batching===!1||!V.isBatchedMesh&&bt.batching===!0||V.isBatchedMesh&&bt.batchingColor===!0&&V._colorsTexture===null||V.isBatchedMesh&&bt.batchingColor===!1&&V._colorsTexture!==null||V.isInstancedMesh&&bt.instancing===!1||!V.isInstancedMesh&&bt.instancing===!0||V.isSkinnedMesh&&bt.skinning===!1||!V.isSkinnedMesh&&bt.skinning===!0||V.isInstancedMesh&&bt.instancingColor===!0&&V.instanceColor===null||V.isInstancedMesh&&bt.instancingColor===!1&&V.instanceColor!==null||V.isInstancedMesh&&bt.instancingMorph===!0&&V.morphTexture===null||V.isInstancedMesh&&bt.instancingMorph===!1&&V.morphTexture!==null||bt.envMap!==Et||G.fog===!0&&bt.fog!==ft||bt.numClippingPlanes!==void 0&&(bt.numClippingPlanes!==J.numPlanes||bt.numIntersection!==J.numIntersection)||bt.vertexAlphas!==zt||bt.vertexTangents!==Xt||bt.morphTargets!==St||bt.morphNormals!==Yt||bt.morphColors!==we||bt.morphTargetsCount!==We||bt.numLightProbeGrids!==mc(w.state.lightProbeGridArray)?se=!0:(bt.outputColorSpace!==dt||bt.toneMapping!==fe)&&(fi=!0):(se=!0,bt.__version=G.version);let qe=bt.currentProgram;(se===!0||fi===!0)&&(qe=fi===!0?Gu(G,N,V,dt,fe):ys(G,N,V),D&&G.isNodeMaterial&&D.onUpdateProgram(G,qe,bt));let gr=!1,Qn=!1,pi=!1,ee=qe.getUniforms(),ke=bt.uniforms;if(ut.useProgram(qe.program)&&(gr=!0,Qn=!0,pi=!0),G.id!==H&&(H=G.id,Qn=!0),gr||$!==E){ut.buffers.depth.getReversed()&&E.reversedDepth!==!0&&(E._reversedDepth=!0,E.updateProjectionMatrix()),ee.setValue(F,"projectionMatrix",E.projectionMatrix),ee.setValue(F,"viewMatrix",E.matrixWorldInverse);let De=ee.map.cameraPosition;De!==void 0&&De.setValue(F,Se.setFromMatrixPosition(E.matrixWorld)),oe.logarithmicDepthBuffer&&ee.setValue(F,"logDepthBufFC",2/(Math.log(E.far+1)/Math.LN2)),(G.isMeshPhongMaterial||G.isMeshToonMaterial||G.isMeshLambertMaterial||G.isMeshBasicMaterial||G.isMeshStandardMaterial||G.isShaderMaterial)&&ee.setValue(F,"isOrthographic",E.isOrthographicCamera===!0),$!==E&&($=E,Qn=!0,pi=!0)}if(bt.needsLights&&(Je.state.sunShadowMap.length>0&&ee.setValue(F,"sunShadowMap",Je.state.sunShadowMap,Ut),Je.state.directionalShadowMap.length>0&&ee.setValue(F,"directionalShadowMap",Je.state.directionalShadowMap,Ut),Je.state.spotShadowMap.length>0&&ee.setValue(F,"spotShadowMap",Je.state.spotShadowMap,Ut),Je.state.pointShadowMap.length>0&&ee.setValue(F,"pointShadowMap",Je.state.pointShadowMap,Ut)),V.isSkinnedMesh){ee.setOptional(F,V,"bindMatrix"),ee.setOptional(F,V,"bindMatrixInverse");let ye=V.skeleton;ye&&(ye.boneTexture===null&&ye.computeBoneTexture(),ee.setValue(F,"boneTexture",ye.boneTexture,Ut))}V.isBatchedMesh&&(ee.setOptional(F,V,"batchingTexture"),ee.setValue(F,"batchingTexture",V._matricesTexture,Ut),ee.setOptional(F,V,"batchingIdTexture"),ee.setValue(F,"batchingIdTexture",V._indirectTexture,Ut),ee.setOptional(F,V,"batchingColorTexture"),V._colorsTexture!==null&&ee.setValue(F,"batchingColorTexture",V._colorsTexture,Ut));let gn=X.morphAttributes;if((gn.position!==void 0||gn.normal!==void 0||gn.color!==void 0)&&Z.update(V,X,qe),(Qn||bt.receiveShadow!==V.receiveShadow)&&(bt.receiveShadow=V.receiveShadow,ee.setValue(F,"receiveShadow",V.receiveShadow)),(G.isMeshStandardMaterial||G.isMeshLambertMaterial||G.isMeshPhongMaterial)&&G.envMap===null&&N.environment!==null&&(ke.envMapIntensity.value=N.environmentIntensity),ke.dfgLUT!==void 0&&(ke.dfgLUT.value=mg()),Qn){if(ee.setValue(F,"toneMappingExposure",R.toneMappingExposure),bt.needsLights&&Vu(ke,pi),ft&&G.fog===!0&&nt.refreshFogUniforms(ke,ft),nt.refreshMaterialUniforms(ke,G,lt,At,w.state.transmissionRenderTarget[E.id]),bt.needsLights&&bt.numLightProbeGrids>0){let ye=v,De=0;for(let Fn of w.state.lightProbeGridArray)Fn.texture!==null&&(ye.textures[De]=Fn.texture,ye.min[De]=Fn.boundingBox.min,ye.max[De]=Fn.boundingBox.max,ye.resolution[De]=Fn.resolution,De++);for(let Fn in ye)ye[Fn].length=De;ke.probesSH.value=ye.textures,ke.probesMin.value=ye.min,ke.probesMax.value=ye.max,ke.probesResolution.value=ye.resolution}ds.upload(F,gc(bt),ke,Ut)}if(G.isShaderMaterial&&G.uniformsNeedUpdate===!0&&(ds.upload(F,gc(bt),ke,Ut),G.uniformsNeedUpdate=!1),G.isSpriteMaterial&&ee.setValue(F,"center",V.center),ee.setValue(F,"modelViewMatrix",V.modelViewMatrix),ee.setValue(F,"normalMatrix",V.normalMatrix),ee.setValue(F,"modelMatrix",V.matrixWorld),G.uniformsGroups!==void 0){let ye=G.uniformsGroups;for(let De=0,Fn=ye.length;De<Fn;De++){let yc=ye[De];Tt.update(yc,qe),Tt.bind(yc,qe)}}return qe}function Vu(E,N){E.ambientLightColor.needsUpdate=N,E.lightProbe.needsUpdate=N,E.sunLights.needsUpdate=N,E.sunLightShadows.needsUpdate=N,E.directionalLights.needsUpdate=N,E.directionalLightShadows.needsUpdate=N,E.pointLights.needsUpdate=N,E.pointLightShadows.needsUpdate=N,E.spotLights.needsUpdate=N,E.spotLightShadows.needsUpdate=N,E.rectAreaLights.needsUpdate=N,E.hemisphereLights.needsUpdate=N}function Wu(E){return E.isMeshLambertMaterial||E.isMeshToonMaterial||E.isMeshPhongMaterial||E.isMeshStandardMaterial||E.isShadowMaterial||E.isShaderMaterial&&E.lights===!0}this.getActiveCubeFace=function(){return q},this.getActiveMipmapLevel=function(){return O},this.getRenderTarget=function(){return j},this.setRenderTargetTextures=function(E,N,X){let G=Lt.get(E);G.__autoAllocateDepthBuffer=E.resolveDepthBuffer===!1,G.__autoAllocateDepthBuffer===!1&&(G.__useRenderToTexture=!1),Lt.get(E.texture).__webglTexture=N,Lt.get(E.depthTexture).__webglTexture=G.__autoAllocateDepthBuffer?void 0:X,G.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(E,N){let X=Lt.get(E);X.__webglFramebuffer=N,X.__useDefaultFramebuffer=N===void 0},this.setRenderTarget=function(E,N=0,X=0){j=E,q=N,O=X;let G=null,V=!1,ft=!1;if(E){let dt=Lt.get(E);if(dt.__useDefaultFramebuffer!==void 0){ut.bindFramebuffer(F.FRAMEBUFFER,dt.__webglFramebuffer),tt.copy(E.viewport),mt.copy(E.scissor),wt=E.scissorTest,ut.viewport(tt),ut.scissor(mt),ut.setScissorTest(wt),H=-1;return}else if(dt.__webglFramebuffer===void 0)Ut.setupRenderTarget(E);else if(dt.__hasExternalTextures)Ut.rebindTextures(E,Lt.get(E.texture).__webglTexture,Lt.get(E.depthTexture).__webglTexture);else if(E.depthBuffer){let zt=E.depthTexture;if(dt.__boundDepthTexture!==zt){if(zt!==null&&Lt.has(zt)&&(E.width!==zt.image.width||E.height!==zt.image.height))throw new Error("THREE.WebGLRenderer: Attached DepthTexture is initialized to the incorrect size.");Ut.setupDepthRenderbuffer(E)}}let _t=E.texture;(_t.isData3DTexture||_t.isDataArrayTexture||_t.isCompressedArrayTexture)&&(ft=!0);let Et=Lt.get(E).__webglFramebuffer;E.isWebGLCubeRenderTarget?(Array.isArray(Et[N])?G=Et[N][X]:G=Et[N],V=!0):E.samples>0&&Ut.useMultisampledRTT(E)===!1?G=Lt.get(E).__webglMultisampledFramebuffer:Array.isArray(Et)?G=Et[X]:G=Et,tt.copy(E.viewport),mt.copy(E.scissor),wt=E.scissorTest}else tt.copy(Ct).multiplyScalar(lt).floor(),mt.copy($t).multiplyScalar(lt).floor(),wt=Jt;if(X!==0&&(G=B),ut.bindFramebuffer(F.FRAMEBUFFER,G)&&ut.drawBuffers(E,G),ut.viewport(tt),ut.scissor(mt),ut.setScissorTest(wt),V){let dt=Lt.get(E.texture);F.framebufferTexture2D(F.FRAMEBUFFER,F.COLOR_ATTACHMENT0,F.TEXTURE_CUBE_MAP_POSITIVE_X+N,dt.__webglTexture,X)}else if(ft){let dt=N;for(let _t=0;_t<E.textures.length;_t++){let Et=Lt.get(E.textures[_t]);F.framebufferTextureLayer(F.FRAMEBUFFER,F.COLOR_ATTACHMENT0+_t,Et.__webglTexture,X,dt)}}else if(E!==null&&X!==0){let dt=Lt.get(E.texture);F.framebufferTexture2D(F.FRAMEBUFFER,F.COLOR_ATTACHMENT0,F.TEXTURE_2D,dt.__webglTexture,X)}H=-1};function _c(E){let N=Lt.get(E);return(N.__readFormat!==E.format||N.__readType!==E.type)&&(N.__readFormat=E.format,N.__readType=E.type,N.__formatReadable=oe.textureFormatReadable(E.format),N.__typeReadable=oe.textureTypeReadable(E.type)),N}this.readRenderTargetPixels=function(E,N,X,G,V,ft,Mt,dt=0){if(!(E&&E.isWebGLRenderTarget)){Ot("WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");return}let _t=Lt.get(E).__webglFramebuffer;if(E.isWebGLCubeRenderTarget&&Mt!==void 0&&(_t=_t[Mt],Array.isArray(_t)&&(_t=_t[0])),_t){ut.bindFramebuffer(F.FRAMEBUFFER,_t);try{let Et=E.textures[dt],zt=Et.format,Xt=Et.type;E.textures.length>1&&F.readBuffer(F.COLOR_ATTACHMENT0+dt);let St=_c(Et);if(St.__formatReadable===!1){Ot("WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");return}if(St.__typeReadable===!1){Ot("WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");return}N>=0&&N<=E.width-G&&X>=0&&X<=E.height-V&&F.readPixels(N,X,G,V,et.convert(zt),et.convert(Xt),ft)}finally{let Et=j!==null?Lt.get(j).__webglFramebuffer:null;ut.bindFramebuffer(F.FRAMEBUFFER,Et)}}},this.readRenderTargetPixelsAsync=async function(E,N,X,G,V,ft,Mt,dt=0){if(!(E&&E.isWebGLRenderTarget))throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let _t=Lt.get(E).__webglFramebuffer;if(E.isWebGLCubeRenderTarget&&Mt!==void 0&&(_t=_t[Mt],Array.isArray(_t)&&(_t=_t[0])),_t)if(N>=0&&N<=E.width-G&&X>=0&&X<=E.height-V){ut.bindFramebuffer(F.FRAMEBUFFER,_t);let Et=E.textures[dt],zt=Et.format,Xt=Et.type;E.textures.length>1&&F.readBuffer(F.COLOR_ATTACHMENT0+dt);let St=_c(Et);if(St.__formatReadable===!1)throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if(St.__typeReadable===!1)throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");let Yt=F.createBuffer();F.bindBuffer(F.PIXEL_PACK_BUFFER,Yt),F.bufferData(F.PIXEL_PACK_BUFFER,ft.byteLength,F.STREAM_READ),F.readPixels(N,X,G,V,et.convert(zt),et.convert(Xt),0),F.bindBuffer(F.PIXEL_PACK_BUFFER,null);let we=j!==null?Lt.get(j).__webglFramebuffer:null;ut.bindFramebuffer(F.FRAMEBUFFER,we);let fe=F.fenceSync(F.SYNC_GPU_COMMANDS_COMPLETE,0);return F.flush(),await Rh(F,fe,4),F.bindBuffer(F.PIXEL_PACK_BUFFER,Yt),F.getBufferSubData(F.PIXEL_PACK_BUFFER,0,ft),F.bindBuffer(F.PIXEL_PACK_BUFFER,null),F.deleteBuffer(Yt),F.deleteSync(fe),ft}else throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")},this.copyFramebufferToTexture=function(E,N=null,X=0){let G=Math.pow(2,-X),V=Math.floor(E.image.width*G),ft=Math.floor(E.image.height*G),Mt=N!==null?N.x:0,dt=N!==null?N.y:0;Ut.setTexture2D(E,0),F.copyTexSubImage2D(F.TEXTURE_2D,X,0,0,Mt,dt,V,ft),ut.unbindTexture()},this.copyTextureToTexture=function(E,N,X=null,G=null,V=0,ft=0){let Mt,dt,_t,Et,zt,Xt,St,Yt,we,fe=E.isCompressedTexture?E.mipmaps[ft]:E.image;if(X!==null)Mt=X.max.x-X.min.x,dt=X.max.y-X.min.y,_t=X.isBox3?X.max.z-X.min.z:1,Et=X.min.x,zt=X.min.y,Xt=X.isBox3?X.min.z:0;else{let ee=Math.pow(2,-V);Mt=Math.floor(fe.width*ee),dt=Math.floor(fe.height*ee),E.isDataArrayTexture?_t=fe.depth:E.isData3DTexture?_t=Math.floor(fe.depth*ee):_t=1,Et=0,zt=0,Xt=0}G!==null?(St=G.x,Yt=G.y,we=G.z):(St=0,Yt=0,we=0);let ce=et.convert(N.format),We=et.convert(N.type),bt;N.isData3DTexture?(Ut.setTexture3D(N,0),bt=F.TEXTURE_3D):N.isDataArrayTexture||N.isCompressedArrayTexture?(Ut.setTexture2DArray(N,0),bt=F.TEXTURE_2D_ARRAY):(Ut.setTexture2D(N,0),bt=F.TEXTURE_2D),ut.activeTexture(F.TEXTURE0),ut.pixelStorei(F.UNPACK_FLIP_Y_WEBGL,N.flipY),ut.pixelStorei(F.UNPACK_PREMULTIPLY_ALPHA_WEBGL,N.premultiplyAlpha),ut.pixelStorei(F.UNPACK_ALIGNMENT,N.unpackAlignment);let Je=ut.getParameter(F.UNPACK_ROW_LENGTH),se=ut.getParameter(F.UNPACK_IMAGE_HEIGHT),fi=ut.getParameter(F.UNPACK_SKIP_PIXELS),qe=ut.getParameter(F.UNPACK_SKIP_ROWS),gr=ut.getParameter(F.UNPACK_SKIP_IMAGES);ut.pixelStorei(F.UNPACK_ROW_LENGTH,fe.width),ut.pixelStorei(F.UNPACK_IMAGE_HEIGHT,fe.height),ut.pixelStorei(F.UNPACK_SKIP_PIXELS,Et),ut.pixelStorei(F.UNPACK_SKIP_ROWS,zt),ut.pixelStorei(F.UNPACK_SKIP_IMAGES,Xt);let Qn=E.isDataArrayTexture||E.isData3DTexture,pi=N.isDataArrayTexture||N.isData3DTexture;if(E.isDepthTexture){let ee=Lt.get(E),ke=Lt.get(N),gn=Lt.get(ee.__renderTarget),ye=Lt.get(ke.__renderTarget);ut.bindFramebuffer(F.READ_FRAMEBUFFER,gn.__webglFramebuffer),ut.bindFramebuffer(F.DRAW_FRAMEBUFFER,ye.__webglFramebuffer);for(let De=0;De<_t;De++)Qn&&(F.framebufferTextureLayer(F.READ_FRAMEBUFFER,F.COLOR_ATTACHMENT0,Lt.get(E).__webglTexture,V,Xt+De),F.framebufferTextureLayer(F.DRAW_FRAMEBUFFER,F.COLOR_ATTACHMENT0,Lt.get(N).__webglTexture,ft,we+De)),F.blitFramebuffer(Et,zt,Et+Mt,zt+dt,St,Yt,St+Mt,Yt+dt,F.DEPTH_BUFFER_BIT,F.NEAREST);ut.bindFramebuffer(F.READ_FRAMEBUFFER,null),ut.bindFramebuffer(F.DRAW_FRAMEBUFFER,null)}else if(V!==0||E.isRenderTargetTexture||Lt.has(E)){let ee=Lt.get(E),ke=Lt.get(N);ut.bindFramebuffer(F.READ_FRAMEBUFFER,P),ut.bindFramebuffer(F.DRAW_FRAMEBUFFER,k);for(let gn=0;gn<_t;gn++)Qn?F.framebufferTextureLayer(F.READ_FRAMEBUFFER,F.COLOR_ATTACHMENT0,ee.__webglTexture,V,Xt+gn):F.framebufferTexture2D(F.READ_FRAMEBUFFER,F.COLOR_ATTACHMENT0,F.TEXTURE_2D,ee.__webglTexture,V),pi?F.framebufferTextureLayer(F.DRAW_FRAMEBUFFER,F.COLOR_ATTACHMENT0,ke.__webglTexture,ft,we+gn):F.framebufferTexture2D(F.DRAW_FRAMEBUFFER,F.COLOR_ATTACHMENT0,F.TEXTURE_2D,ke.__webglTexture,ft),V!==0?F.blitFramebuffer(Et,zt,Et+Mt,zt+dt,St,Yt,St+Mt,Yt+dt,F.COLOR_BUFFER_BIT,F.NEAREST):pi?F.copyTexSubImage3D(bt,ft,St,Yt,we+gn,Et,zt,Mt,dt):F.copyTexSubImage2D(bt,ft,St,Yt,Et,zt,Mt,dt);ut.bindFramebuffer(F.READ_FRAMEBUFFER,null),ut.bindFramebuffer(F.DRAW_FRAMEBUFFER,null)}else pi?E.isDataTexture||E.isData3DTexture?F.texSubImage3D(bt,ft,St,Yt,we,Mt,dt,_t,ce,We,fe.data):N.isCompressedArrayTexture?F.compressedTexSubImage3D(bt,ft,St,Yt,we,Mt,dt,_t,ce,fe.data):F.texSubImage3D(bt,ft,St,Yt,we,Mt,dt,_t,ce,We,fe):E.isDataTexture?F.texSubImage2D(F.TEXTURE_2D,ft,St,Yt,Mt,dt,ce,We,fe.data):E.isCompressedTexture?F.compressedTexSubImage2D(F.TEXTURE_2D,ft,St,Yt,fe.width,fe.height,ce,fe.data):F.texSubImage2D(F.TEXTURE_2D,ft,St,Yt,Mt,dt,ce,We,fe);ut.pixelStorei(F.UNPACK_ROW_LENGTH,Je),ut.pixelStorei(F.UNPACK_IMAGE_HEIGHT,se),ut.pixelStorei(F.UNPACK_SKIP_PIXELS,fi),ut.pixelStorei(F.UNPACK_SKIP_ROWS,qe),ut.pixelStorei(F.UNPACK_SKIP_IMAGES,gr),ft===0&&N.generateMipmaps===!0&&N.mipmapsAutoUpdate===!0&&F.generateMipmap(bt),ut.unbindTexture()},this.initRenderTarget=function(E){Lt.get(E).__webglFramebuffer===void 0&&Ut.setupRenderTarget(E)},this.initTexture=function(E){E.isCubeTexture?Ut.setTextureCube(E,0):E.isData3DTexture?Ut.setTexture3D(E,0):E.isDataArrayTexture||E.isCompressedArrayTexture?Ut.setTexture2DArray(E,0):Ut.setTexture2D(E,0),ut.unbindTexture()},this.resetState=function(){q=0,O=0,j=null,ut.reset(),ht.reset()},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return fn}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(t){this._outputColorSpace=t;let e=this.getContext();e.drawingBufferColorSpace=Kt._getDrawingBufferColorSpace(t),e.unpackColorSpace=Kt._getUnpackColorSpace()}};var cr=40075016686e-3,gg=14;var pe=Math.PI/180,xg=s=>cr/Math.pow(2,s),du=xg(gg);function tc(s,t){let e=Math.max(-85.05,Math.min(85.05,t))*pe;return{x:(s+180)/360*cr,y:(1-Math.log(Math.tan(e)+1/Math.cos(e))/Math.PI)/2*cr}}function fu(s,t){let e=s/cr*360-180,n=Math.PI-2*Math.PI*t/cr,i=Math.atan(Math.sinh(n))/pe;return{lon:e,lat:i}}function pu(s,t,e){let n=e.getUTCMonth(),i=n>=3&&n<=9||n===2&&e.getUTCDate()>=26||n===9&&e.getUTCDate()<26,r=n>=3&&n<=9||n===2&&e.getUTCDate()>=10,a=n>=9||n<=2;if(t>35&&t<72&&s>-10.5&&s<40)return s<-5.5&&t>36&&t<44||s<2&&t>49.8?i?1:0:s>30&&t>41?3:s>20&&(t>55||t<46.5||s>22.5)?i?3:2:i?2:1;if(t>15&&t<72&&s>-170&&s<-50){let o;return s>-87.5?o=-5:s>-101.5?o=-6:s>-114.5?o=-7:s>-141?o=-8:o=-9,s>-115&&s<-109&&t>31&&t<37?-7:r?o+1:o}return t<-9&&t>-45&&s>112&&s<154?s<129?8:s<138?t<-26&&a?10.5:9.5:t>-29?10:a?11:10:s>129&&s<146&&t>30&&t<46?9:s>73&&s<135&&t>18&&t<54?8:s>68&&s<97&&t>6&&t<36?5.5:s>51&&s<57&&t>22&&t<27?4:Math.round(s/15)}function mu(s,t,e){let a=pe*23.4397,o=s/864e5-.5+2440588-2451545,l=pe*(357.5291+.98560028*o),c=pe*(1.9148*Math.sin(l)+.02*Math.sin(2*l)+3e-4*Math.sin(3*l)),u=l+c+pe*102.9372+Math.PI,f=Math.asin(Math.sin(a)*Math.sin(u)),d=Math.atan2(Math.sin(u)*Math.cos(a),Math.cos(u)),h=pe*-e,g=pe*t,p=pe*(280.16+360.9856235*o)-h-d,m=Math.asin(Math.sin(g)*Math.sin(f)+Math.cos(g)*Math.cos(f)*Math.cos(p)),x=Math.atan2(Math.sin(p),Math.cos(p)*Math.sin(g)-Math.tan(f)*Math.cos(g));return{altitude:m,azimuth:x}}function gu(s,t,e){let a=pe*23.4397,o=s/864e5-.5+2440588-2451545,l=pe*(218.316+13.176396*o),c=pe*(134.963+13.064993*o),u=pe*(93.272+13.22935*o),f=l+pe*6.289*Math.sin(c),d=pe*5.128*Math.sin(u),h=Math.asin(Math.sin(d)*Math.cos(a)+Math.cos(d)*Math.sin(a)*Math.sin(f)),g=Math.atan2(Math.sin(f)*Math.cos(a)-Math.tan(d)*Math.sin(a),Math.cos(f)),y=pe*-e,p=pe*t,m=pe*(280.16+360.9856235*o)-y-g,x=Math.asin(Math.sin(p)*Math.sin(h)+Math.cos(p)*Math.cos(h)*Math.cos(m)),M=Math.atan2(Math.sin(m),Math.cos(m)*Math.sin(p)-Math.tan(h)*Math.cos(p)),v=pe*(280.46+.9856474*o),T=((f-v)/(2*Math.PI)%1+1)%1;return{altitude:x,azimuth:M,phase:T}}var _g=1,ec=class{constructor(t,e,n,i){this.id=_g++,this.tile=e;let r=t.pts.length/3;this.n=r,this.pts=new Float64Array(r*3);for(let o=0;o<r;o++)this.pts[o*3]=t.pts[o*3]+n,this.pts[o*3+1]=t.pts[o*3+1],this.pts[o*3+2]=t.pts[o*3+2]+i;this.cum=new Float64Array(r);for(let o=1;o<r;o++)this.cum[o]=this.cum[o-1]+Math.hypot(this.pts[o*3]-this.pts[o*3-3],this.pts[o*3+2]-this.pts[o*3-1]);this.len=this.cum[r-1],Object.assign(this,{keyA:t.keyA,keyB:t.keyB,clipA:t.clipA,clipB:t.clipB,cls:t.cls,rank:t.rank,oneway:t.oneway,ramp:t.ramp,lanes:t.lanes,laneW:t.laneW,groupOff:t.groupOff,width:t.width,speed:t.speed,traffic:t.traffic,brunnel:t.brunnel}),this.nodeA=null,this.nodeB=null,this.vmax=new Float32Array(r);for(let o=0;o<r;o++){if(o===0||o===r-1){this.vmax[o]=999;continue}let l=this.pts[o*3]-this.pts[o*3-3],c=this.pts[o*3+2]-this.pts[o*3-1],u=this.pts[o*3+3]-this.pts[o*3],f=this.pts[o*3+5]-this.pts[o*3+2],d=Math.hypot(l,c),h=Math.hypot(u,f),g=Math.acos(Math.max(-1,Math.min(1,(l*u+c*f)/(d*h||1)))),y=g>.001?(d+h)/2/g:1e6;this.vmax[o]=Math.sqrt(3.2*y)}let a=Float32Array.from(this.vmax);for(let o=1;o<r-1;o++){let l=this.vmax[o];for(let c=o-3;c<=o+3;c++)c>0&&c<r-1&&(l=Math.min(l,this.vmax[c]*(1+Math.abs(this.cum[c]-this.cum[o])/60)));a[o]=l}this.vmax=a}sample(t,e){let n=this.cum,i=this.n;t<=0&&(t=0),t>=this.len&&(t=this.len);let r=0,a=i-1;for(;a-r>1;){let h=r+a>>1;n[h]<=t?r=h:a=h}let o=n[a]-n[r],l=o>0?(t-n[r])/o:0,c=this.pts;e.x=c[r*3]+(c[a*3]-c[r*3])*l,e.y=c[r*3+1]+(c[a*3+1]-c[r*3+1])*l,e.z=c[r*3+2]+(c[a*3+2]-c[r*3+2])*l;let u=c[a*3]-c[r*3],f=c[a*3+2]-c[r*3+2],d=Math.hypot(u,f)||1;return e.tx=u/d,e.tz=f/d,e.slope=o>0?(c[a*3+1]-c[r*3+1])/o:0,e.seg=r,e}vmaxAt(t){let e=this.cum,n=0,i=this.n-1;for(;i-n>1;){let r=n+i>>1;e[r]<=t?n=r:i=r}return Math.min(this.vmax[n],this.vmax[i])}},uo=class{constructor(){this.nodes=new Map,this.edgesByTile=new Map,this.edgeCount=0,this.dangling=new Set}node(t){let e=this.nodes.get(t);return e||(e={key:t,links:[],x:0,y:0,z:0,alias:null},this.nodes.set(t,e)),e}addTile(t,e,n,i){let r=[];for(let a of e){let o=new ec(a,t,n,i);o.len<.5||r.push(o)}for(let a of r)a.nodeA=this._attach(a,!0),a.nodeB=this._attach(a,!1);return this.edgesByTile.set(t.key,r),this.edgeCount+=r.length,r}_attach(t,e){let n=e?t.keyA:t.keyB,i=e?t.clipA:t.clipB,r=e?0:t.n-1,a=t.pts[r*3],o=t.pts[r*3+1],l=t.pts[r*3+2],c=this.nodes.get(n);if(!c&&i){for(let u of this._nearDangling(a,l))if(Math.hypot(u.x-a,u.z-l)<2.5){c=u;break}}return c||(c=this.node(n),c.x=a,c.y=o,c.z=l,c.clip=i),c.links.push({e:t,atStart:e}),c.clip&&c.links.length===1?this.dangling.add(c):this.dangling.delete(c),c}_nearDangling(t,e){let n=[];for(let i of this.dangling)Math.abs(i.x-t)<3&&Math.abs(i.z-e)<3&&n.push(i);return n}removeTile(t){let e=this.edgesByTile.get(t.key);if(e){for(let n of e){for(let i of[n.nodeA,n.nodeB])i&&(i.links=i.links.filter(r=>r.e!==n),i.links.length===0?(this.nodes.delete(i.key),this.dangling.delete(i)):i.clip&&i.links.length===1&&this.dangling.add(i));n.dead=!0}this.edgeCount-=e.length,this.edgesByTile.delete(t.key)}}*allEdges(){for(let t of this.edgesByTile.values())yield*t}exits(t,e){let n=e?t.nodeB:t.nodeA;if(!n)return[];let i=[];for(let r of n.links){if(r.e===t&&r.atStart===!e)continue;let a=r.atStart?1:-1;r.e.oneway===1&&a!==1||r.e.oneway===-1&&a!==-1||i.push({e:r.e,dir:a})}return i}};var nc=8;var xu=[{w:13.5,lanes:3,margin:.5,shoulder:1.75},{w:9.5,lanes:2,margin:.5,shoulder:1.5},{w:7.5},{w:15},{w:5.5},{w:3.2},{w:6,lanes:1},{w:12}];function hr(s,t){let e=s.lanes,n=s.laneW;return s.oneway?s.groupOff+((e-1)/2-t)*n:(e-t-.5)*n}function fo(s,t){let e=document.createElement("canvas");return e.width=s,e.height=t,e}function _u(s,t,e,n,i,r,a=1){let o=s.getImageData(t,e,n,i),l=a;for(let c=0;c<o.data.length;c+=4){l=l*16807%2147483647;let u=(l/2147483647-.5)*r;o.data[c]+=u,o.data[c+1]+=u,o.data[c+2]+=u}s.putImageData(o,t,e)}function yu(s){let i=fo(256*nc,512),r=i.getContext("2d"),a=512/36,o="#e9e9e4",l="#e3c04a";for(let u=0;u<nc;u++){let f=xu[u],d=u*256,h=256/f.w,g=x=>d+x*h,y=u===5?"#8c7a5c":u===4?"#4d4f52":u===7?"#3d3e40":"#3f4144";if(r.fillStyle=y,r.fillRect(d,0,256,512),_u(r,d,0,256,512,u===5?60:26,7+u),u!==5){r.globalAlpha=.12,r.fillStyle="#000";let x=M=>r.fillRect(g(M)-.45*h,0,.9*h,512);if(f.lanes){let M=(f.w-(f.margin||.5)-(f.shoulder||.5))/f.lanes;for(let v=0;v<f.lanes;v++){let T=(f.margin||.5)+M*(v+.5);x(T-.9),x(T+.9)}}else(u===2||u===4)&&(x(f.w*.25-.9),x(f.w*.25+.9),x(f.w*.75-.9),x(f.w*.75+.9));r.globalAlpha=1}let p=(x,M,v=o)=>{r.fillStyle=v,r.fillRect(g(x)-M*h/2,0,Math.max(1.5,M*h),512)},m=(x,M,v,T,w=o)=>{r.fillStyle=w;for(let _=0;_<36;_+=v+T)r.fillRect(g(x)-M*h/2,_*a,Math.max(1.5,M*h),v*a)};if(u===0||u===1){let x=f.margin,M=(f.w-f.margin-f.shoulder)/f.lanes;p(x,.15);for(let v=1;v<f.lanes;v++)m(x+M*v,.15,6,12);p(x+M*f.lanes,.25),r.fillStyle="rgba(255,255,255,0.04)",r.fillRect(g(x+M*f.lanes+.15),0,(f.shoulder-.15)*h,512)}else if(u===2)p(.3,.12),p(f.w-.3,.12),m(f.w/2,.12,3,6);else if(u===3)p(.4,.15),p(f.w-.4,.15),p(f.w/2-.15,.12),p(f.w/2+.15,.12),m(f.w*.25+.1,.12,6,12),m(f.w*.75-.1,.12,6,12);else if(u===6)p(.5,.15),p(f.w-.75,.2);else if(u===7){for(let x=0;x<36;x+=2)r.fillStyle=x/2%2?"#d22":"#eee",r.fillRect(g(0),x*a,1*h,2*a),r.fillRect(g(f.w-1),x*a,1*h,2*a);p(1.2,.15),p(f.w-1.2,.15)}else u===4&&(r.globalAlpha=.25,p(.2,.1),p(f.w-.2,.1),r.globalAlpha=1)}let c=new Si(i);return c.wrapS=en,c.wrapT=vi,c.colorSpace=be,c.anisotropy=s.capabilities.getMaxAnisotropy(),c.generateMipmaps=!0,c.minFilter=hn,c}function vu(s){let i=fo(512,512),r=fo(512,512),a=i.getContext("2d"),o=r.getContext("2d");a.fillStyle="#f2f2f2",a.fillRect(0,0,512,512),_u(a,0,0,512,512,14,3),o.fillStyle="#000",o.fillRect(0,0,512,512);let l=512/4,c=512/4,u=11,f=()=>(u=u*16807%2147483647)/2147483647;for(let h=0;h<4;h++)for(let g=0;g<4;g++){let y=g*l+l*.22,p=h*c+c*.22,m=l*.56,x=c*.56;a.fillStyle="#9a9a9a",a.fillRect(y-3,p-3,m+6,x+6);let M=a.createLinearGradient(y,p,y+m,p+x);if(M.addColorStop(0,"#4a5866"),M.addColorStop(.5,"#6e7f8f"),M.addColorStop(1,"#3b4652"),a.fillStyle=M,a.fillRect(y,p,m,x),a.fillStyle="rgba(255,255,255,0.12)",a.fillRect(y,p,m,x*.35),a.fillStyle="#8a8a8a",a.fillRect(y+m/2-1.5,p,3,x),a.fillStyle="#cfcfcf",a.fillRect(y-5,p+x+3,m+10,5),f()<.38){let v=f();o.fillStyle=v<.7?`rgb(255,${200+Math.floor(f()*30)},${120+Math.floor(f()*50)})`:v<.9?"rgb(235,240,255)":"rgb(140,170,255)",o.globalAlpha=.55+f()*.45,o.fillRect(y,p,m,x),o.globalAlpha=1}}let d=(h,g)=>{let y=new Si(h);return y.wrapS=y.wrapT=vi,y.colorSpace=g?be:Tn,y.anisotropy=Math.min(8,s.capabilities.getMaxAnisotropy()),y};return{map:d(i,!0),emissive:d(r,!0)}}function Zn(s,t){let e=s.attributes.position.count,n=new Float32Array(e*3),i=new vt(t);for(let r=0;r<e;r++)n[r*3]=i.r,n[r*3+1]=i.g,n[r*3+2]=i.b;return s.setAttribute("color",new re(n,3)),s}function Ie(s){let t=0,e=0,n=s.map(f=>(f.index,f));for(let f of n)t+=f.attributes.position.count,e+=f.index?f.index.count:f.attributes.position.count;let i=new Float32Array(t*3),r=new Float32Array(t*3),a=new Float32Array(t*3),o=new Uint32Array(e),l=0,c=0;for(let f of n){let d=f.attributes.position.count;if(i.set(f.attributes.position.array,l*3),r.set(f.attributes.normal.array,l*3),f.attributes.color?a.set(f.attributes.color.array,l*3):a.fill(1,l*3,(l+d)*3),f.index)for(let h=0;h<f.index.count;h++)o[c++]=f.index.array[h]+l;else for(let h=0;h<d;h++)o[c++]=l+h;l+=d}let u=new xe;return u.setAttribute("position",new re(i,3)),u.setAttribute("normal",new re(r,3)),u.setAttribute("color",new re(a,3)),u.setIndex(new re(o,1)),u.computeBoundingSphere(),u}function Mu(){let s=Zn(new Ue(.18,.28,3,6).translate(0,1.5,0),"#5a4330"),t=new Hs(2.6,1);t.scale(1,1.15,1).translate(0,5.2,0);let e=t.attributes.position;for(let c=0;c<e.count;c++){let u=.85+Math.abs(Math.sin(c*12.9898)*43758.5453%1)*.3;e.setXYZ(c,e.getX(c)*u,5.2+(e.getY(c)-5.2)*u,e.getZ(c)*u)}t.computeVertexNormals(),Zn(t,"#4b6b2e");let n=Ie([s,t]),i=Zn(new Ue(.15,.25,3,6).translate(0,1.5,0),"#4a3628"),r=Zn(new wi(2.4,5.5,7).translate(0,5,0),"#2f4a2a"),a=Zn(new wi(1.8,4.5,7).translate(0,7.6,0),"#34522d"),o=Zn(new wi(1.1,3.2,7).translate(0,9.8,0),"#3a5a31"),l=Ie([i,r,a,o]);return[n,l]}function Su(){let s=Zn(new Ue(.07,.1,7.5,6).translate(0,3.75,0),"#5d6166"),t=Zn(new Me(.08,.08,1.6).translate(0,7.45,-.75),"#5d6166"),e=Zn(new Me(.35,.12,.6).translate(0,7.4,-1.45),"#40444a");return Ie([s,t,e])}function po(){let t=fo(64,64),e=t.getContext("2d"),n=e.createRadialGradient(64/2,64/2,0,64/2,64/2,64/2);n.addColorStop(0,"rgba(255,255,255,1)"),n.addColorStop(.18,"rgba(255,255,255,0.75)"),n.addColorStop(.45,"rgba(255,255,255,0.18)"),n.addColorStop(1,"rgba(255,255,255,0)"),e.fillStyle=n,e.fillRect(0,0,64,64);let i=new Si(t);return i.colorSpace=be,i}var yg="https://tiles.openfreemap.org/planet",vg="https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png";function ur(s,t={}){if(!s)return null;let e=new xe;return e.setAttribute("position",new re(s.position,3)),s.normal&&e.setAttribute("normal",new re(s.normal,3,!0)),s.uv&&e.setAttribute("uv",new re(s.uv,2)),s.color&&!t.noColor&&e.setAttribute("color",new re(s.color,3,!0)),e.setIndex(new re(s.index,1)),e.computeBoundingSphere(),e.computeBoundingBox(),e}var mo=class{constructor(t){this.cell=t,this.map=new Map}add(t,e,n,i,r){let a=this.cell;for(let o=Math.floor(e/a);o<=Math.floor(i/a);o++)for(let l=Math.floor(t/a);l<=Math.floor(n/a);l++){let c=l*1e5+o,u=this.map.get(c);u||this.map.set(c,u=[]),u.push(r)}}get(t,e){return this.map.get(Math.floor(t/this.cell)*1e5+Math.floor(e/this.cell))}},go=class{constructor(t,e,n){this.renderer=t,this.scene=e,this.settings=n,this.root=new Ee,this.root.name="world",e.add(this.root),this.tiles=new Map,this.graph=new uo,this.s=1,this.origin={x:0,z:0},this.workers=[],this.pending=new Map,this.ready=[],this.reqId=1,this.generation=0,this.status="",this.night=0,this.listeners={tileAdded:[],tileRemoved:[]},this._makeMaterials()}on(t,e){this.listeners[t].push(e)}_makeMaterials(){let t=this.renderer;this.roadTex=yu(t);let e=vu(t);this.mats={road:new Re({map:this.roadTex,roughness:.92,metalness:0,polygonOffset:!0,polygonOffsetFactor:-2,polygonOffsetUnits:-4}),struct:new Re({vertexColors:!0,roughness:.85,side:cn}),lights:new Cn({vertexColors:!0,side:cn,toneMapped:!1}),building:new Re({vertexColors:!0,map:e.map,emissiveMap:e.emissive,emissive:new vt(1,.85,.6),emissiveIntensity:0,roughness:.82,metalness:.05}),tree:new Re({vertexColors:!0,roughness:.95,flatShading:!0}),lamp:new Re({vertexColors:!0,roughness:.6,metalness:.4}),glow:new Pn({size:9,map:po(),color:new vt(1,.78,.48),transparent:!0,opacity:0,depthWrite:!1,blending:Ci,sizeAttenuation:!0,toneMapped:!1})},this.treeGeos=Mu(),this.lampGeo=Su()}async init(t={}){let e=t.tiles;if(!e){let a=await fetch(t.tilejson||yg);if(!a.ok)throw new Error("Kartenserver nicht erreichbar (HTTP "+a.status+")");e=(await a.json()).tiles[0]}this.tileUrl=e;let n=`(()=>{var hn=new TextDecoder("utf-8"),ee=class{constructor(e){this.b=e,this.p=0,this.dv=new DataView(e.buffer,e.byteOffset,e.byteLength)}varint(){let e=this.b,n=this.p,o=e[n++],r=o&127;if(o<128)return this.p=n,r;if(o=e[n++],r|=(o&127)<<7,o<128)return this.p=n,r;if(o=e[n++],r|=(o&127)<<14,o<128)return this.p=n,r;if(o=e[n++],r|=(o&127)<<21,o<128)return this.p=n,r;let s=268435456;do o=e[n++],r+=(o&127)*s,s*=128;while(o>=128);return this.p=n,r}skip(e){if(e===0)for(;this.b[this.p++]>=128;);else if(e===1)this.p+=8;else if(e===2){let n=this.varint();this.p+=n}else if(e===5)this.p+=4;else throw new Error("Unbekannter Wire-Typ "+e)}string(){let e=this.varint(),n=hn.decode(this.b.subarray(this.p,this.p+e));return this.p+=e,n}};function pn(t,e){let n=null;for(;t.p<e;){let o=t.varint(),r=o>>3,s=o&7;if(r===1)n=t.string();else if(r===2)n=t.dv.getFloat32(t.p,!0),t.p+=4;else if(r===3)n=t.dv.getFloat64(t.p,!0),t.p+=8;else if(r===4)n=t.varint(),n>=9223372036854776e3&&(n-=18446744073709552e3);else if(r===5)n=t.varint();else if(r===6){let i=t.varint();n=i%2===0?i/2:-(i+1)/2}else r===7?n=t.varint()!==0:t.skip(s)}return n}function xn(t,e){let n={name:"",extent:4096,keys:[],values:[],featRanges:[]};for(;t.p<e;){let o=t.varint(),r=o>>3,s=o&7;if(r===1)n.name=t.string();else if(r===2){let i=t.varint();n.featRanges.push(t.p,t.p+i),t.p+=i}else if(r===3)n.keys.push(t.string());else if(r===4){let i=t.varint(),f=t.p+i;n.values.push(pn(t,f)),t.p=f}else r===5?n.extent=t.varint():t.skip(s)}return n}function dn(t,e,n){let o=[],r=0,s=0,i=0,f=0,a=null;for(;t.p<e;){if(f===0){let y=t.varint();i=y&7,f=y>>3}if(f--,i===1||i===2){let y=t.varint(),l=t.varint();r+=y>>>1^-(y&1),s+=l>>>1^-(l&1),i===1?(a=[r,s],o.push(a)):a.push(r,s)}else if(i===7)a&&n===3&&(a.closed=!0);else break}return o}function yn(t){let e=0;for(let n=0,o=t.length;n<o;n+=2){let r=(n+2)%o;e+=t[n]*t[r+1]-t[r]*t[n+1]}return e/2}function ut(t){let e=[],n=null;for(let o of t){if(o.length<6)continue;let r=yn(o);r!==0&&(r>0||!n?(n={outer:o,holes:[],area:Math.abs(r)},e.push(n)):(n.holes.push(o),n.area-=Math.abs(r)))}return e}function ye(t,e){let n=new Uint8Array(t),o=new ee(n),r={};for(;o.p<n.length;){let s=o.varint(),i=s>>3,f=s&7;if(i===3&&f===2){let a=o.varint(),y=o.p+a,l=xn(o,y);if(o.p=y,e&&!e.has(l.name))continue;let p=[],b=l.featRanges;for(let g=0;g<b.length;g+=2){let u=b[g+1];o.p=b[g];let m={id:0,type:0,props:{},geom:null},x=-1,d=-1;for(;o.p<u;){let L=o.varint(),T=L>>3,O=L&7;if(T===1)m.id=o.varint();else if(T===2){let W=o.varint(),F=o.p+W;for(;o.p<F;){let E=o.varint(),P=o.varint();m.props[l.keys[E]]=l.values[P]}}else if(T===3)m.type=o.varint();else if(T===4){let W=o.varint();x=o.p,d=o.p+W,o.p=d}else o.skip(O)}x>=0&&(o.p=x,m.geom=dn(o,d,m.type)),p.push(m)}o.p=y,r[l.name]={extent:l.extent,features:p}}else o.skip(f)}return r}var q={MW3:0,MW2:1,TWO:2,DUAL:3,MINOR:4,DIRT:5,RAMP:6,RACE:7},ne=8,me=36;var mn=new Set(["motorway","trunk","primary","secondary","tertiary","minor","service","track","raceway","busway"]),gn={motorway:9,trunk:8,primary:7,secondary:6,tertiary:5,raceway:5,minor:4,busway:3,service:2,track:1};function Mn(t){return t===1||t==="1"||t===!0||t==="yes"?1:t===-1||t==="-1"?-1:0}function ge(t){let e=t.class;if(!mn.has(e))return null;let n=Mn(t.oneway),o=t.ramp===1||t.ramp==="1"||t.ramp===!0,r=gn[e]||1,s;switch(e){case"motorway":o?s={slot:q.RAMP,width:6,lanes:1,laneW:4,speed:80,traffic:.6}:n?s={slot:q.MW3,width:13.5,lanes:3,laneW:3.75,groupOff:-.625,speed:130,traffic:3.2}:s={slot:q.DUAL,width:15,lanes:2,laneW:3.5,speed:130,traffic:3};break;case"trunk":o?s={slot:q.RAMP,width:6,lanes:1,laneW:4,speed:70,traffic:.5}:n?s={slot:q.MW2,width:9.5,lanes:2,laneW:3.75,groupOff:-.5,speed:110,traffic:2}:s={slot:q.TWO,width:8.5,lanes:1,laneW:3.75,speed:100,traffic:1.6};break;case"primary":n?s={slot:q.MW2,width:8,lanes:2,laneW:3.5,groupOff:-.25,speed:60,traffic:1.3}:s={slot:q.TWO,width:8,lanes:1,laneW:3.5,speed:90,traffic:1.3};break;case"secondary":n?s={slot:q.RAMP,width:5.5,lanes:1,laneW:3.5,speed:50,traffic:.9}:s={slot:q.TWO,width:7,lanes:1,laneW:3.25,speed:80,traffic:1};break;case"tertiary":n?s={slot:q.RAMP,width:5,lanes:1,laneW:3.25,speed:50,traffic:.6}:s={slot:q.TWO,width:6.5,lanes:1,laneW:3,speed:70,traffic:.7};break;case"minor":s={slot:q.MINOR,width:n?4:5.5,lanes:1,laneW:n?3:2.6,speed:30,traffic:.25};break;case"busway":s={slot:q.MINOR,width:4,lanes:1,laneW:3,speed:30,traffic:0};break;case"service":s={slot:q.MINOR,width:3.5,lanes:1,laneW:3,speed:20,traffic:.03};break;case"track":s={slot:q.DIRT,width:3.2,lanes:1,laneW:3,speed:30,traffic:0};break;case"raceway":s={slot:q.RACE,width:12,lanes:1,laneW:6,speed:250,traffic:0};break;default:return null}return s.cls=e,s.rank=r,s.oneway=n,s.ramp=o,s.groupOff===void 0&&(s.groupOff=0),t.surface==="unpaved"&&s.slot!==q.DIRT&&e!=="motorway"&&(s.slot=q.DIRT,s.speed=Math.min(s.speed,60)),s}var Ct=40075016686e-3,Vt=14,Ft=13,bn=Math.PI/180,wn=t=>Ct/Math.pow(2,t),N=wn(Vt);function Me(t,e){let n=t/Ct*360-180,o=Math.PI-2*Math.PI*e/Ct,r=Math.atan(Math.sinh(o))/bn;return{lon:n,lat:r}}var vn=[[-11,49.8,1.8,61],[112,-44,154,-10],[166,-47.5,179,-34],[128.5,30,146,46],[68,6,92,35.5],[88,20.5,92.7,26.6],[97.3,5.5,105.7,20.5],[95,-11,141,7.5],[11.5,-35,41,-8.5],[29,-12,42,4.5],[113.8,22.1,114.5,22.6],[32.2,34.5,34.7,35.75],[14.1,35.7,14.7,36.1]];function be(t,e){for(let n of vn)if(t>=n[0]&&e>=n[1]&&t<=n[2]&&e<=n[3])return!(n[0]===11.5&&t<20&&e>-17.5);return!1}function we(t,e){return e>66||e<-60?"arctic":t>114&&t<150&&e<-18&&e>-33?"outback":t>-17&&t<35&&e>15&&e<32||t>34&&t<60&&e>13&&e<33?"desert":t>47&&t<72&&e>25&&e<38||t>-120&&t<-103&&e>31&&e<42?"arid":t>-116.5&&t<-114&&e>35.5&&e<36.6?"desert":t>12&&t<26&&e>-29&&e<-17||t>74&&t<120&&e>36&&e<46?"arid":t>-75&&t<-68&&e>-30&&e<-17?"desert":"temperate"}function nt(t,e=0,n=0){let o=t*374761393+e*668265263+n*2246822519|0;return o=Math.imul(o^o>>>13,1274126177),o^=o>>>16,(o>>>0)/4294967296}function ve(t){let e=t>>>0;return function(){e=e+1831565813|0;let n=Math.imul(e^e>>>15,1|e);return n=n+Math.imul(n^n>>>7,61|n)^n,((n^n>>>14)>>>0)/4294967296}}var ze=null;function ke(t){ze=t}var zn=new Set(["transportation","transportation_name","building","water","waterway","landcover","landuse","park","aeroway","place"]),pt=new Map,kn=90;async function An(t,e){let n=ze.replace("{z}",Vt).replace("{x}",t).replace("{y}",e),o;for(let r=0;r<3;r++)try{let s=await fetch(n,{mode:"cors"});if(s.status===404||s.status===204)return null;if(!s.ok)throw new Error("HTTP "+s.status);return await s.arrayBuffer()}catch(s){o=s,await new Promise(i=>setTimeout(i,500*(r+1)))}throw o}function Tn(t){let e=t?ye(t,zn):{},n=4096;for(let i in e){n=e[i].extent;break}let o=[],r=[],s=e.transportation;if(s)for(let i of s.features){if(i.type!==2||!i.geom)continue;let f=i.props;if(f.class==="rail"||f.class==="transit"){if(f.brunnel==="tunnel")continue;r.push({parts:i.geom,props:f});continue}let a=ge(f);if(!a){o.push({parts:i.geom,props:f,prof:null,brunnel:f.brunnel||""});continue}o.push({parts:i.geom,props:f,prof:a,brunnel:f.brunnel==="bridge"||f.brunnel==="tunnel"?f.brunnel:""})}return{extent:n,layers:e,roads:o,rails:r}}function Tt(t,e){let n=Math.pow(2,Vt);t=(t%n+n)%n;let o=t+"/"+e,r=pt.get(o);if(r)return pt.delete(o),pt.set(o,r),r;for(r=An(t,e).then(Tn),r.catch(()=>pt.delete(o)),pt.set(o,r);pt.size>kn;){let s=pt.keys().next().value;pt.delete(s)}return r}var Te="https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png";function Le(t){t&&(Te=t)}var $=256,Lt=Math.pow(2,Ft)*$/Ct,lt=new Map,oe=160;function Ie(t,e){return t+"/"+e}async function Ln(t,e){let n=Te.replace("{z}",Ft).replace("{x}",t).replace("{y}",e);for(let o=0;o<3;o++)try{let r=await fetch(n,{mode:"cors"});if(r.status===404)return null;if(!r.ok)throw new Error("HTTP "+r.status);let s=await r.blob(),i=await createImageBitmap(s,{colorSpaceConversion:"none",premultiplyAlpha:"none"}),a=new OffscreenCanvas($,$).getContext("2d",{willReadFrequently:!0});a.drawImage(i,0,0),i.close&&i.close();let y=a.getImageData(0,0,$,$).data,l=new Float32Array($*$);for(let p=0,b=0;p<l.length;p++,b+=4){let g=y[b]*256+y[b+1]+y[b+2]/256-32768;g<-3&&(g=-3),l[p]=g}return l}catch(r){if(o===2)return console.warn("DEM-Fehler",n,r),null;await new Promise(s=>setTimeout(s,400*(o+1)))}return null}function In(t,e){let n=Ie(t,e),o=lt.get(n);if(o)return lt.delete(n),lt.set(n,o),o.promise;if(o={data:null,promise:null},o.promise=Ln(t,e).then(r=>(o.data=r,r)),lt.set(n,o),lt.size>oe){for(let[r,s]of lt)if((s.data!==null||lt.size>oe*1.5)&&lt.delete(r),lt.size<=oe)break}return o.promise}async function It(t,e,n,o){let r=Math.pow(2,Ft),s=Math.floor((t*Lt-2)/$),i=Math.floor((n*Lt+2)/$),f=Math.max(0,Math.floor((e*Lt-2)/$)),a=Math.min(r-1,Math.floor((o*Lt+2)/$)),y=[];for(let l=f;l<=a;l++)for(let p=s;p<=i;p++)y.push(In((p%r+r)%r,l));await Promise.all(y)}function Jt(t,e){let n=Math.pow(2,Ft),o=Math.floor(t/$),r=Math.floor(e/$),s=t-o*$,i=e-r*$;o=(o%n+n)%n,r<0&&(r=0),r>=n&&(r=n-1);let f=lt.get(Ie(o,r));return!f||!f.data?NaN:f.data[i*$+s]}var Ae=0;function xt(t,e){let n=t*Lt-.5,o=e*Lt-.5,r=Math.floor(n),s=Math.floor(o),i=n-r,f=o-s,a=Jt(r,s),y=Jt(r+1,s),l=Jt(r,s+1),p=Jt(r+1,s+1);if(a!==a||y!==y||l!==l||p!==p){let g=[a,y,l,p].filter(m=>m===m),u=g.length?g.reduce((m,x)=>m+x,0)/g.length:Ae;a!==a&&(a=u),y!==y&&(y=u),l!==l&&(l=u),p!==p&&(p=u)}let b=(a*(1-i)+y*i)*(1-f)+(l*(1-i)+p*i)*f;return Ae=b,b}var _n=10;function _e(t,e,n,o){let r=new Float64Array(t.length);for(let s=0;s<t.length;s+=2)r[s]=e*o+t[s],r[s+1]=n*o+t[s+1];return r}function Sn(t,e,n){let o={seg:-1,t:0,d2:1/0};for(let r=0;r+3<t.length;r+=2){let s=t[r],i=t[r+1],f=t[r+2],a=t[r+3],y=f-s,l=a-i,p=y*y+l*l,b=p>0?((e-s)*y+(n-i)*l)/p:0;b=b<0?0:b>1?1:b;let g=s+y*b-e,u=i+l*b-n,m=g*g+u*u;m<o.d2&&(o={seg:r/2,t:b,d2:m})}return o}async function se(t,e,n,o,r,s,i,f){if(f>9)return{pts:[],portal:!1};let a=t[0]-n*r,y=t[1]-o*r,l=a>=0&&a<=r&&y>=0&&y<=r,p=l?n:Math.floor(t[0]/r),b=l?o:Math.floor(t[1]/r),g;try{g=await Tt(p,b)}catch{return{pts:[],portal:!1}}if(!g||g.extent!==r)return{pts:[],portal:!1};let u=t[0]-e[0],m=t[1]-e[1],x=Math.hypot(u,m)||1,d=null;for(let c=0;c<g.roads.length;c++){let h=g.roads[c];if(!(h.brunnel!==s||!h.prof))for(let M=0;M<h.parts.length;M++){let z=p+"/"+b+":"+c+":"+M;if(i.has(z))continue;let v=_e(h.parts[M],p,b,r),_=Sn(v,t[0],t[1]);if(_.d2>2.25)continue;let S=v[_.seg*2+2]-v[_.seg*2],I=v[_.seg*2+3]-v[_.seg*2+1],C=Math.hypot(S,I)||1,A=(S*u+I*m)/(C*x),k=_.seg===0&&_.t<.01,D=_.seg===v.length/2-2&&_.t>.99,H=Math.abs(A)+(k||D?.5:0)-Math.sqrt(_.d2)*.1;h.prof.cls===void 0&&(H-=1),(!d||H>d.score)&&(d={score:H,g:v,n:_,dot:A,vk:z,atStart:k,atEnd:D})}}if(!d)return{pts:[],portal:!0};i.add(d.vk);let{g:L,n:T}=d,O=L.length/2,W;d.atStart?W=!0:d.atEnd?W=!1:W=d.dot>=0;let F=[];if(W)for(let c=T.seg+1;c<O;c++)F.push([L[c*2],L[c*2+1]]);else for(let c=T.seg;c>=0;c--)F.push([L[c*2],L[c*2+1]]);if(F.length===0)return{pts:[],portal:!0};let E=F[F.length-1],P=F.length>1?F[F.length-2]:t,w=await se(E,P,p,b,r,s,i,f+1);return{pts:F.concat(w.pts),portal:w.portal}}function On(t,e,n){let o=Math.max(0,Math.min(1,(n-t)/(e-t)));return o*o*(3-2*o)}async function Rn(t,e,n,o,r,s){let i=n.extent,f=n.roads[o],a=_e(f.parts[r],t,e,i),y=a.length/2,l=new Set([t+"/"+e+":"+o+":"+r]),p=[];for(let A=0;A<y;A++)p.push([a[A*2],a[A*2+1]]);if(y<2)return null;let b=await se(p[y-1],p[y-2],t,e,i,f.brunnel,l,0),g=await se(p[0],p[1],t,e,i,f.brunnel,l,0),u=g.pts.slice().reverse().concat(p,b.pts),m=[u[0]];for(let A=1;A<u.length;A++){let k=m[m.length-1],D=u[A];Math.abs(k[0]-D[0])+Math.abs(k[1]-D[1])>.05&&m.push(D)}u=m;let x=u[0],d=u[u.length-1];(x[0]>d[0]||x[0]===d[0]&&x[1]>d[1])&&u.reverse();let L=N/i*s,T=new Float64Array(u.length);for(let A=1;A<u.length;A++)T[A]=T[A-1]+Math.hypot(u[A][0]-u[A-1][0],u[A][1]-u[A-1][1])*L;let O=T[T.length-1],W=1/0,F=1/0,E=-1/0,P=-1/0;for(let A of u)W=Math.min(W,A[0]),F=Math.min(F,A[1]),E=Math.max(E,A[0]),P=Math.max(P,A[1]);let w=N/i;await It(W*w,F*w,E*w,P*w);let c=Math.max(2,Math.ceil(O/_n)+1),h=O/(c-1),M=new Float32Array(c),z=new Float64Array(c*2),v=0;for(let A=0;A<c;A++){let k=A*h;for(;v<u.length-2&&T[v+1]<k;)v++;let D=T[v+1]-T[v],H=D>0?Math.min(1,Math.max(0,(k-T[v])/D)):0,j=u[v][0]+(u[v+1][0]-u[v][0])*H,Z=u[v][1]+(u[v+1][1]-u[v][1])*H;z[A*2]=j,z[A*2+1]=Z,M[A]=xt(j*w,Z*w)}let _=M[0],S=M[c-1],I=new Float32Array(c),C=.05;if(f.brunnel==="bridge"){let A=Math.min(O*.015,4);for(let k=0;k<c;k++){let D=k/(c-1);I[k]=Math.max(_+(S-_)*D+A*Math.sin(Math.PI*D),M[k]+1*Math.sin(Math.PI*D))}for(let k=1;k<c;k++)I[k]=Math.max(I[k],I[k-1]-C*h);for(let k=c-2;k>=0;k--)I[k]=Math.max(I[k],I[k+1]-C*h)}else{let A=Math.min(O*.03,30);for(let k=0;k<c;k++){let D=k/(c-1),H=Math.min(k*h,O-k*h),j=7.5*On(0,70,H);I[k]=Math.min(_+(S-_)*D-A*Math.sin(Math.PI*D),M[k]-j)}for(let k=1;k<c;k++)I[k]=Math.min(I[k],I[k-1]+C*h);for(let k=c-2;k>=0;k--)I[k]=Math.min(I[k],I[k+1]+C*h)}return I[0]=_,I[c-1]=S,{chain:u,cum:T,L:O,step:h,prof:I,terr:M,pos:z,brunnel:f.brunnel,portalA:g.portal,portalB:b.portal}}function Se(t,e){let n=Math.max(0,Math.min(t.prof.length-1,e/t.step)),o=Math.min(t.prof.length-2,Math.floor(n)),r=n-o;return t.prof[o]*(1-r)+t.prof[o+1]*r}function Dt(t,e,n){let o=1/0,r=0,s=t.chain;for(let i=0;i<s.length-1;i++){let f=s[i][0],a=s[i][1],y=s[i+1][0],l=s[i+1][1],p=y-f,b=l-a,g=p*p+b*b,u=g>0?((e-f)*p+(n-a)*b)/g:0;u=u<0?0:u>1?1:u;let m=f+p*u-e,x=a+b*u-n,d=m*m+x*x;d<o&&(o=d,r=t.cum[i]+(t.cum[i+1]-t.cum[i])*u)}return{d:r,d2:o}}async function Oe(t,e,n,o){let r=n.extent,s=new Map,i=[];for(let f=0;f<n.roads.length;f++){let a=n.roads[f];if(!(!a.brunnel||!a.prof))for(let y=0;y<a.parts.length;y++){let l=f+":"+y;if(s.has(l))continue;let p=a.parts[y],b=t*r+p[0],g=e*r+p[1],u=t*r+p[p.length-2],m=e*r+p[p.length-1],x=null;for(let d of i)if(d.brunnel===a.brunnel&&Dt(d,b,g).d2<.5&&Dt(d,u,m).d2<.5){x=d;break}if(!x){try{x=await Rn(t,e,n,f,y,o)}catch(d){console.warn("Kettenfehler",d),x=null}x&&i.push(x)}x&&s.set(l,x)}}return{map:s,chains:i}}var dt=class{constructor(){this.p=[],this.n=[],this.uv=[],this.c=[],this.i=[],this.count=0}v(e,n,o,r,s,i,f,a,y,l,p){return this.p.push(e,n,o),this.n.push(r,s,i),this.uv.push(f,a),this.c.push(y,l,p),this.count++}tri(e,n,o){this.i.push(e,n,o)}quad(e,n,o,r){this.i.push(e,n,o,e,o,r)}wall(e,n,o,r,s,i,f,a,y,l=0,p=0,b=0,g=!1){let u=r-n,m=-(o-e),x=Math.hypot(u,m)||1;u/=x,m/=x,g&&(u=-u,m=-m);let d=this.v(e,s,n,u,0,m,l,s*b,y[0],y[1],y[2]),L=this.v(o,f,r,u,0,m,p,f*b,y[0],y[1],y[2]),T=this.v(o,a,r,u,0,m,p,a*b,y[0],y[1],y[2]),O=this.v(e,i,n,u,0,m,l,i*b,y[0],y[1],y[2]);g?this.i.push(d,L,T,d,T,O):this.i.push(d,T,L,d,O,T)}get empty(){return this.count===0}out(e=!0,n=!0){if(this.count===0)return null;let o=new Int8Array(this.n.length);for(let s=0;s<o.length;s++)o[s]=Math.max(-127,Math.min(127,Math.round(this.n[s]*127)));let r={position:new Float32Array(this.p),normal:o,index:this.count>65535?new Uint32Array(this.i):new Uint16Array(this.i)};if(n&&(r.uv=new Float32Array(this.uv)),e){let s=new Uint8Array(this.c.length);for(let i=0;i<s.length;i++)s[i]=Math.max(0,Math.min(255,Math.round(this.c[i]*255)));r.color=s}return r}};function Xt(t,e=[]){if(!t)return e;if(ArrayBuffer.isView(t))return e.includes(t.buffer)||e.push(t.buffer),e;if(t instanceof ImageBitmap)return e.push(t),e;if(Array.isArray(t)){for(let n of t)Xt(n,e);return e}if(typeof t=="object")for(let n in t)Xt(t[n],e);return e}function Re(t){if(typeof t!="string")return null;let e=t.trim().replace("#","");if(e.length===3&&(e=e[0]+e[0]+e[1]+e[1]+e[2]+e[2]),e.length!==6)return null;let n=parseInt(e,16);return Number.isNaN(n)?null:[(n>>16&255)/255,(n>>8&255)/255,(n&255)/255]}var Cn=8;function Fn(t,e,n){let o=[],r=null;for(let s=0;s+3<t.length;s+=2){let i=t[s],f=t[s+1],a=t[s+2],y=t[s+3],l=e[s/2],p=e[s/2+1],b=a-i,g=y-f,u=0,m=1,x=[-b,b,-g,g],d=[i,n-i,f,n-f],L=!0;for(let w=0;w<4;w++)if(x[w]===0){if(d[w]<0){L=!1;break}}else{let c=d[w]/x[w];if(x[w]<0){if(c>m){L=!1;break}c>u&&(u=c)}else{if(c<u){L=!1;break}c<m&&(m=c)}}if(!L){r=null;continue}let T=i+b*u,O=f+g*u,W=i+b*m,F=f+g*m,E=l+(p-l)*u,P=l+(p-l)*m;(!r||u>0)&&(r={u:[T],v:[O],d:[E],clip:[u>0]},o.push(r)),r.u.push(W),r.v.push(F),r.d.push(P),r.clip.push(m<1),m<1&&(r=null)}return o.filter(s=>s.u.length>=2)}function Ce(t,e,n,o,r,s,i,f){let a=n-t,y=o-e,l=i-r,p=f-s,b=a*p-y*l;if(Math.abs(b)<1e-9)return null;let g=((r-t)*p-(s-e)*l)/b,u=((r-t)*y-(s-e)*a)/b;return g<0||g>1||u<0||u>1?null:{t:g,u}}function We(t,e,n,o,r,s,i){let f=t.extent,a=N/f*o,y=N/f,l=e*N,p=n*N,b=(c,h)=>xt(l+c*y,p+h*y),g=[],u=new Map;for(let c=0;c<t.roads.length;c++){let h=t.roads[c];if(h.prof)for(let M=0;M<h.parts.length;M++){let z=h.parts[M],v=z.length/2;if(v<2)continue;let _=new Float64Array(v);for(let S=1;S<v;S++)_[S]=_[S-1]+Math.hypot(z[S*2]-z[S*2-2],z[S*2+1]-z[S*2-1])*a;if(h.brunnel){let S=r.map.get(c+":"+M);if(S){let I=Dt(S,e*f+z[0],n*f+z[1]).d,C=Dt(S,e*f+z[z.length-2],n*f+z[z.length-1]).d,A=_[v-1]||1;u.set(c+":"+M,{chain:S,off:I,scale:(C-I)/A})}}for(let S of Fn(z,_,f))g.push({ri:c,pi:M,r:h,...S})}}let m=(c,h)=>Math.round((e*f+c)*8)+","+Math.round((n*f+h)*8),x=new Map;for(let c of g){c.keys=new Array(c.u.length);for(let h=0;h<c.u.length;h++){let M=m(c.u[h],c.v[h]);c.keys[h]=M;let z=h===0||h===c.u.length-1;x.set(M,(x.get(M)||0)+(z?2:1))}}let d=[];for(let c of g){let h=0,M=c.u.length;for(let z=1;z<M;z++)if(z===M-1||x.get(c.keys[z])>=2){let v={x:[],z:[],d:[]};for(let _=h;_<=z;_++){let S=c.u[_]*a,I=c.v[_]*a;if(_>h){let C=v.x[v.x.length-1],A=v.z[v.z.length-1],k=v.d[v.d.length-1],D=Math.hypot(S-C,I-A);if(D<.05)continue;let H=Math.ceil(D/Cn);for(let j=1;j<H;j++){let Z=j/H;v.x.push(C+(S-C)*Z),v.z.push(A+(I-A)*Z),v.d.push(k+(c.d[_]-k)*Z)}}v.x.push(S),v.z.push(I),v.d.push(c.d[_])}v.x.length>=2&&d.push({ri:c.ri,pi:c.pi,prof:c.r.prof,brunnel:c.r.brunnel,props:c.r.props,keyA:c.keys[h],keyB:c.keys[z],clipA:c.clip[h],clipB:c.clip[z],...v}),h=z}}for(let c of d){let h=c.x.length;c.hT=new Float32Array(h),c.h=new Float32Array(h);for(let M=0;M<h;M++)c.hT[M]=b(c.x[M]/a,c.z[M]/a);if(c.info=c.brunnel?u.get(c.ri+":"+c.pi):null,c.cd=null,c.info){c.cd=new Float32Array(h);for(let M=0;M<h;M++)c.cd[M]=c.info.off+c.info.scale*c.d[M]}}let L=[];for(let c of t.rails)for(let h of c.parts){let M=[],z=[];for(let v=0;v<h.length;v+=2)M.push(h[v]*a),z.push(h[v+1]*a);L.push({x:M,z})}let T=new Set;for(let c of d){if(c.brunnel!=="bridge"||!c.info)continue;let h=c.info.chain;if(h.L>320||!h.portalA||!h.portalB)continue;let M=v=>{let _=v[0]-e*f,S=v[1]-n*f;return _>0&&_<f&&S>0&&S<f};if(!M(h.chain[0])||!M(h.chain[h.chain.length-1]))continue;let z=[];for(let v=0;v<c.x.length-1;v++){let _=c.x[v],S=c.z[v],I=c.x[v+1],C=c.z[v+1];for(let A of d)if(!(A.brunnel||A===c))for(let k=0;k<A.x.length-1;k++){let D=Ce(_,S,I,C,A.x[k],A.z[k],A.x[k+1],A.z[k+1]);D&&z.push({d:c.cd[v]+(c.cd[v+1]-c.cd[v])*D.t,h:A.hT[k]+(A.hT[k+1]-A.hT[k])*D.u+6})}for(let A of L)for(let k=0;k<A.x.length-1;k++){let D=Ce(_,S,I,C,A.x[k],A.z[k],A.x[k+1],A.z[k+1]);D&&z.push({d:c.cd[v]+(c.cd[v+1]-c.cd[v])*D.t,h:b((A.x[k]+(A.x[k+1]-A.x[k])*D.u)/a,(A.z[k]+(A.z[k+1]-A.z[k])*D.u)/a)+7})}}if(z.length){h.profRaised||(h.prof=Float32Array.from(h.prof),h.profRaised=!0);for(let v=0;v<h.prof.length;v++){let _=v*h.step;for(let S of z)h.prof[v]=Math.max(h.prof[v],S.h-.045*Math.abs(_-S.d))}T.add(h)}}for(let c of d){let h=c.x.length;for(let M=0;M<h;M++)c.h[M]=c.cd?Se(c.info.chain,c.cd[M]):c.hT[M]}let O=new Map,W=(c,h,M)=>{let z=O.get(c);z||O.set(c,z=[]),z.push({e:h,atStart:M})};for(let c of d)W(c.keyA,c,!0),W(c.keyB,c,!1);let F=new Map,E=[];for(let c of d){if(!c.brunnel)continue;let h=c.x.length;for(let[M,z,v]of[[c.keyA,c.h[0],c.hT[0]],[c.keyB,c.h[h-1],c.hT[h-1]]])z>v+.3&&(!F.has(M)||F.get(M)<z)&&(F.set(M,z),E.push(M))}let P=.05,w=0;for(;E.length&&w++<5e3;){let c=E.pop(),h=F.get(c);for(let{e:M,atStart:z}of O.get(c)||[]){if(M.brunnel)continue;let v=M.x.length,_=0;for(let S=0;S<v;S++){let I=z?S:v-1-S;if(S>0){let A=z?I-1:I+1;_+=Math.hypot(M.x[I]-M.x[A],M.z[I]-M.z[A])}let C=h-P*_;if(C<=M.h[I]+.01)break;if(M.h[I]=C,S===v-1){let A=z?M.keyB:M.keyA;(!F.has(A)||F.get(A)<C-.05)&&(F.set(A,C),E.push(A))}}}}return{edges:d,k:a,raisedChains:T}}function Dn(t){let e=t.x.length,n=new Float32Array(e),o=new Float32Array(e),r=new Float32Array(e);for(let s=0;s<e;s++){let i=Math.max(0,s-1),f=Math.min(e-1,s+1),a=t.x[f]-t.x[i],y=t.z[f]-t.z[i],l=Math.hypot(a,y)||1;a/=l,y/=l,n[s]=-y,o[s]=a;let p=1;if(s>0&&s<e-1){let b=t.x[s]-t.x[s-1],g=t.z[s]-t.z[s-1],u=Math.hypot(b,g)||1;b/=u,g/=u;let m=n[s]*-g+o[s]*b;p=1/Math.max(.5,m)}r[s]=p}return{rx:n,rz:o,sc:r}}var gt=[.62,.61,.58],Kt=[.45,.44,.42],Wn=[.66,.68,.7],En=[.46,.48,.5],Fe=[.3,.31,.32],De=[.78,.77,.72],Yt=[.3,.3,.31];function Ee(t,e,n,o,r){let s=new dt,i=new dt,f=new dt,a=[],y=.5/2048;for(let l of t){let p=l.prof,b=l.x.length,g=p.width/2,{rx:u,rz:m,sc:x}=Dn(l),d=.06+p.rank*.012,L=p.oneway===-1!==e,T=p.slot/ne+y,O=(p.slot+1)/ne-y;if(L){let w=T;T=O,O=w}let W=r()*4,F=0,E=-1,P=-1;for(let w=0;w<b;w++){w>0&&(F+=Math.hypot(l.x[w]-l.x[w-1],l.z[w]-l.z[w-1]));let c=g*x[w],h=l.h[w]+d,M=W+F/me,z=s.v(l.x[w]-u[w]*c,h,l.z[w]-m[w]*c,0,1,0,T,M,1,1,1),v=s.v(l.x[w]+u[w]*c,h,l.z[w]+m[w]*c,0,1,0,O,M,1,1,1);w>0&&s.i.push(E,P,z,P,v,z),E=z,P=v}if(l.lift=d,l.brunnel==="bridge"){for(let c=0;c<b-1;c++){let h=c+1,M=l.h[c]+d,z=l.h[h]+d;for(let k of[-1,1]){let D=(g+.35)*x[c]*k,H=(g+.35)*x[h]*k,j=(g+.02)*x[c]*k,Z=(g+.02)*x[h]*k,Y=l.x[c]+u[c]*D,R=l.z[c]+m[c]*D,U=l.x[h]+u[h]*H,B=l.z[h]+m[h]*H,V=l.x[c]+u[c]*j,X=l.z[c]+m[c]*j,G=l.x[h]+u[h]*Z,Q=l.z[h]+m[h]*Z;i.wall(Y,R,U,B,M-1.6,M+1,z-1.6,z+1,gt,0,0,0,k<0),i.wall(V,X,G,Q,M-.05,M+1,z-.05,z+1,gt,0,0,0,k>0);let tt=i.v(Y,M+1,R,0,1,0,0,0,...gt),st=i.v(U,z+1,B,0,1,0,0,0,...gt),rt=i.v(G,z+1,Q,0,1,0,0,0,...gt),ct=i.v(V,M+1,X,0,1,0,0,0,...gt);i.i.push(tt,rt,st,tt,ct,rt)}let v=(g+.35)*x[c],_=(g+.35)*x[h],S=i.v(l.x[c]-u[c]*v,M-1.6,l.z[c]-m[c]*v,0,-1,0,0,0,...Kt),I=i.v(l.x[c]+u[c]*v,M-1.6,l.z[c]+m[c]*v,0,-1,0,0,0,...Kt),C=i.v(l.x[h]+u[h]*_,z-1.6,l.z[h]+m[h]*_,0,-1,0,0,0,...Kt),A=i.v(l.x[h]-u[h]*_,z-1.6,l.z[h]-m[h]*_,0,-1,0,0,0,...Kt);i.i.push(S,I,C,S,C,A)}let w=15;for(let c=1;c<b;c++){let h=Math.hypot(l.x[c]-l.x[c-1],l.z[c]-l.z[c-1]);if(w+=h,w<32)continue;w=0;let M=o(l.x[c],l.z[c]),z=l.h[c]+d-1.6;if(z-M<2.5)continue;let v=Math.min(g*.5,2.2),_=.9,S=-m[c],I=u[c],C=l.x[c],A=l.z[c],k=[[-v,-_],[v,-_],[v,_],[-v,_]].map(([D,H])=>[C+u[c]*D+S*H,A+m[c]*D+I*H]);for(let D=0;D<4;D++){let H=k[D],j=k[(D+1)%4];i.wall(H[0],H[1],j[0],j[1],M-2,z,M-2,z,gt,0,0,0,!0)}}}else if(l.brunnel==="tunnel")for(let c=0;c<b-1;c++){let h=c+1,M=l.h[c]+d,z=l.h[h]+d,v=(g+1)*x[c],_=(g+1)*x[h],S=l.x[c]-u[c]*v,I=l.z[c]-m[c]*v,C=l.x[h]-u[h]*_,A=l.z[h]-m[h]*_,k=l.x[c]+u[c]*v,D=l.z[c]+m[c]*v,H=l.x[h]+u[h]*_,j=l.z[h]+m[h]*_;i.wall(S,I,C,A,M-.4,M+5.6,z-.4,z+5.6,De,0,0,0,!1),i.wall(k,D,H,j,M-.4,M+5.6,z-.4,z+5.6,De,0,0,0,!0);let Z=i.v(S,M+5.6,I,0,-1,0,0,0,...Yt),Y=i.v(k,M+5.6,D,0,-1,0,0,0,...Yt),R=i.v(H,z+5.6,j,0,-1,0,0,0,...Yt),U=i.v(C,z+5.6,A,0,-1,0,0,0,...Yt);i.i.push(Z,Y,R,Z,R,U);let B=.25,V=f.v(l.x[c]-u[c]*B-u[c]*g*.5,M+5.6-.05,l.z[c]-m[c]*B-m[c]*g*.5,0,-1,0,0,0,1,.93,.75),X=f.v(l.x[c]+u[c]*B-u[c]*g*.5,M+5.6-.05,l.z[c]+m[c]*B-m[c]*g*.5,0,-1,0,0,0,1,.93,.75),G=f.v(l.x[h]+u[h]*B-u[h]*g*.5,z+5.6-.05,l.z[h]+m[h]*B-m[h]*g*.5,0,-1,0,0,0,1,.93,.75),Q=f.v(l.x[h]-u[h]*B-u[h]*g*.5,z+5.6-.05,l.z[h]-m[h]*B-m[h]*g*.5,0,-1,0,0,0,1,.93,.75);f.i.push(V,X,G,V,G,Q)}else if(p.cls==="motorway"||p.cls==="trunk"&&p.oneway)for(let w of[-1,1]){if(p.ramp&&w<0&&p.oneway)continue;let c=0;for(let h=0;h<b-1;h++){let M=h+1,z=(g+.45)*x[h]*w,v=(g+.45)*x[M]*w,_=l.x[h]+u[h]*z,S=l.z[h]+m[h]*z,I=l.x[M]+u[M]*v,C=l.z[M]+m[M]*v,A=l.h[h]+d,k=l.h[M]+d;i.wall(_,S,I,C,A+.6,A+.76,k+.6,k+.76,Wn,0,0,0,w>0),i.wall(_,S,I,C,A+.46,A+.6,k+.46,k+.6,En,0,0,0,w>0);let D=Math.hypot(I-_,C-S);for(let H=(4-c)%4;H<D;H+=4){let j=D>0?H/D:0,Z=_+(I-_)*j+u[h]*w*.12,Y=S+(C-S)*j+m[h]*w*.12,R=A+(k-A)*j,U=(I-_)/(D||1)*.07,B=(C-S)/(D||1)*.07;i.wall(Z-U,Y-B,Z+U,Y+B,R-.3,R+.72,R-.3,R+.72,Fe,0,0,0,w>0),i.wall(Z-u[h]*.07,Y-m[h]*.07,Z+u[h]*.07,Y+m[h]*.07,R-.3,R+.72,R-.3,R+.72,Fe,0,0,0,!1)}c=(c+D)%4}}if(!l.brunnel&&n>.35&&p.rank>=4&&p.rank<=7&&a.length<2400){let w=r()*30,c=1;for(let h=1;h<b;h++){if(w+=Math.hypot(l.x[h]-l.x[h-1],l.z[h]-l.z[h-1]),w<34)continue;w=0;let M=p.rank>=6?c:e?-1:1;c=-c;let z=(g+1.2)*M;a.push(l.x[h]+u[h]*z,l.h[h]+d,l.z[h]+m[h]*z,Math.atan2(-u[h]*M,-m[h]*M))}}}return{road:s.out(!1,!0),struct:i.out(!0,!1),lights:f.out(!0,!1),lamps:new Float32Array(a)}}function He(t){let e=[];for(let n of t){let o=n.x.length,r=new Float32Array(o*3);for(let i=0;i<o;i++)r[i*3]=n.x[i],r[i*3+1]=n.h[i]+(n.lift||.1),r[i*3+2]=n.z[i];let s=n.prof;e.push({pts:r,keyA:n.keyA,keyB:n.keyB,clipA:n.clipA,clipB:n.clipB,cls:s.cls,rank:s.rank,oneway:s.oneway,ramp:s.ramp,lanes:s.lanes,laneW:s.laneW,groupOff:s.groupOff,width:s.width,speed:s.speed,traffic:s.traffic,slot:s.slot,brunnel:n.brunnel})}return e}var re=class{constructor(e,n){this.cell=n,this.n=Math.ceil(e/n)+2,this.cells=new Map,this.segs=[]}add(e,n){let o=this.segs.length;this.segs.push(e);let r=this.cell,s=Math.floor((Math.min(e.ax,e.bx)-n)/r),i=Math.floor((Math.max(e.ax,e.bx)+n)/r),f=Math.floor((Math.min(e.az,e.bz)-n)/r),a=Math.floor((Math.max(e.az,e.bz)+n)/r);for(let y=f;y<=a;y++)for(let l=s;l<=i;l++){let p=l*4096+y,b=this.cells.get(p);b||this.cells.set(p,b=[]),b.push(o)}}query(e,n){return this.cells.get(Math.floor(e/this.cell)*4096+Math.floor(n/this.cell))}};function Pe(t,e,n,o,r){let s=N*n,i=s/o,f=1/n,a=t*N,y=e*N,l=new re(s,24),p=i*.75,b=i*1.75;for(let m of r){if(m.brunnel==="tunnel")continue;let x=m.prof.width/2;for(let d=0;d<m.x.length-1;d++)m.brunnel==="bridge"&&(m.h[d]-m.hT[d]>2||m.h[d+1]-m.hT[d+1]>2)||l.add({ax:m.x[d],az:m.z[d],bx:m.x[d+1],bz:m.z[d+1],ha:m.h[d],hb:m.h[d+1],hw:x,rank:m.prof.rank},x+b)}let g=o+1,u=new Float32Array(g*g);for(let m=0;m<g;m++)for(let x=0;x<g;x++){let d=x*i,L=m*i,T=xt(a+d*f,y+L*f),O=l.query(d,L);if(O){let W=0,F=0,E=1/0;for(let P of O){let w=l.segs[P],c=w.bx-w.ax,h=w.bz-w.az,M=c*c+h*h,z=M>0?((d-w.ax)*c+(L-w.az)*h)/M:0;z=z<0?0:z>1?1:z;let v=Math.hypot(w.ax+c*z-d,w.az+h*z-L),_=w.hw+p,S=w.hw+b;if(v>S)continue;let I=v<=_?1:1-(v-_)/(S-_);(I>W+.001||Math.abs(I-W)<=.001&&v<E)&&(W=I,E=v,F=w.ha+(w.hb-w.ha)*z-.3)}W>0&&(T=T+(F-T)*W)}u[m*g+x]=T}return{heights:u,N:o,cs:i,size:s}}function Be(t,e,n){let{heights:o,N:r,cs:s}=t,i=r+1,f=e/s,a=n/s;f=Math.max(0,Math.min(r-1e-6,f)),a=Math.max(0,Math.min(r-1e-6,a));let y=Math.floor(f),l=Math.floor(a),p=f-y,b=a-l,g=o[l*i+y],u=o[l*i+y+1],m=o[(l+1)*i+y],x=o[(l+1)*i+y+1];return p+b<=1?g+(u-g)*p+(m-g)*b:x+(m-x)*(1-p)+(u-x)*(1-b)}function Ue(t,e){let{heights:n,N:o,cs:r,size:s}=t,i=o+1,f=4*i,a=i*i+f,y=new Float32Array(a*3),l=new Int8Array(a*3),p=new Float32Array(a*2);for(let x=0;x<i;x++)for(let d=0;d<i;d++){let L=x*i+d;y[L*3]=d*r,y[L*3+1]=n[L],y[L*3+2]=x*r;let T=n[x*i+Math.max(0,d-1)],O=n[x*i+Math.min(o,d+1)],W=n[Math.max(0,x-1)*i+d],F=n[Math.min(o,x+1)*i+d],E=d>0&&d<o?2*r:r,P=x>0&&x<o?2*r:r,w=-(O-T)/E,c=-(F-W)/P,h=1,M=Math.hypot(w,h,c);w/=M,h/=M,c/=M,l[L*3]=Math.round(w*127),l[L*3+1]=Math.round(h*127),l[L*3+2]=Math.round(c*127),p[L*2]=d/o,p[L*2+1]=x/o}let b=[];for(let x=0;x<o;x++)for(let d=0;d<o;d++){let L=x*i+d,T=L+1,O=L+i,W=O+1;b.push(L,O,T,T,O,W)}let g=[];if(e)for(let x of e){if(x.brunnel!=="tunnel")continue;let d=x.prof.width/2+4;for(let L=0;L<x.x.length;L++){let T=x.x[L],O=x.z[L];Math.min(T,O,s-T,s-O)<12&&g.push({x:T,z:O,r:d})}}let u=i*i,m=[Array.from({length:i},(x,d)=>d),Array.from({length:i},(x,d)=>o*i+(o-d)),Array.from({length:i},(x,d)=>(o-d)*i),Array.from({length:i},(x,d)=>d*i+o)];for(let x of m){let d=u;for(let L of x)y[u*3]=y[L*3],y[u*3+1]=y[L*3+1]-6,y[u*3+2]=y[L*3+2],l[u*3]=l[L*3],l[u*3+1]=l[L*3+1],l[u*3+2]=l[L*3+2],p[u*2]=p[L*2],p[u*2+1]=p[L*2+1],u++;for(let L=0;L<x.length-1;L++){let T=x[L],O=x[L+1],W=d+L,F=d+L+1;if(g.length){let E=(y[T*3]+y[O*3])/2,P=(y[T*3+2]+y[O*3+2])/2,w=!1;for(let c of g)if(Math.hypot(c.x-E,c.z-P)<c.r+r){w=!0;break}if(w)continue}b.push(T,O,F,T,F,W,T,F,O,T,W,F)}}return{position:y,normal:l,uv:p,index:a>65535?new Uint32Array(b):new Uint16Array(b)}}var Ne={temperate:"#7f9358",outback:"#b5653a",desert:"#d2b07a",arid:"#b9a678",arctic:"#e9eef0"},Ze={temperate:["#a5a15e","#8f9f52","#b8a96c","#7e994e","#c4b47a","#9aa85a","#6f8c47","#b39d5f"],outback:["#b9743f","#a9653a","#c08048"],desert:["#cfb27d","#c7a570"],arid:["#b8a676","#a99c6c","#c2ae7c"],arctic:["#d9e0e2"]},ie={wood:"#3d5a2c",forest:"#3d5a2c",grass:"#86a35a",wetland:"#6c8b66",sand:"#d9c89a",beach:"#e2d3a5",ice:"#eef4f7",rock:"#8e8b85",bare_rock:"#8e8b85",scree:"#a29d95",farmland:null},Hn={residential:"#a9a497",suburb:"#a9a497",neighbourhood:"#a9a497",commercial:"#a39f9c",retail:"#a89c99",industrial:"#9b9aa0",railway:"#8f8a82",cemetery:"#7f9e6a",military:"#9a9b86",quarry:"#b2aca2",stadium:"#7aa660",pitch:"#6ea85a",school:"#b1a998",university:"#b1a998",college:"#b1a998",hospital:"#b3a8a4",playground:"#8bb06a",theme_park:"#9cb57a",zoo:"#8aa96a",garages:"#9a978f",dam:"#8f8f8f",track:"#9c7d5e",bus_station:"#9a978f",library:"#b1a998",kindergarten:"#b1a998"},Wt=null;function Pn(){if(Wt)return Wt;let t=256;Wt=new OffscreenCanvas(t,t);let e=Wt.getContext("2d"),n=e.createImageData(t,t),o=new Float32Array(t*t);for(let[r,s]of[[8,.5],[32,.3],[128,.2]]){let i=new Float32Array((r+1)*(r+1));for(let f=0;f<i.length;f++)i[f]=nt(f,r,7);for(let f=0;f<t;f++)for(let a=0;a<t;a++){let y=a/t*r,l=f/t*r,p=Math.floor(y),b=Math.floor(l),g=y-p,u=l-b,m=(T,O)=>i[O%r*(r+1)+T%r],x=g*g*(3-2*g),d=u*u*(3-2*u),L=(m(p,b)*(1-x)+m(p+1,b)*x)*(1-d)+(m(p,b+1)*(1-x)+m(p+1,b+1)*x)*d;o[f*t+a]+=L*s}}for(let r=0;r<t*t;r++){let s=Math.max(0,Math.min(255,o[r]*255+(nt(r,3)-.5)*40));n.data[r*4]=n.data[r*4+1]=n.data[r*4+2]=s,n.data[r*4+3]=255}return e.putImageData(n,0,0),Wt}function at(t,e){t.beginPath();for(let n of e)for(let o of[n.outer,...n.holes]){t.moveTo(o[0],o[1]);for(let r=2;r<o.length;r+=2)t.lineTo(o[r],o[r+1]);t.closePath()}}function yt(t,e){t.beginPath();for(let n of e){t.moveTo(n[0],n[1]);for(let o=2;o<n.length;o+=2)t.lineTo(n[o],n[o+1])}}function je(t,e,n,o,r,s,i){let f=new OffscreenCanvas(e,e),a=f.getContext("2d"),y=e/n,l=1/o;a.fillStyle=Ne[r]||Ne.temperate,a.fillRect(0,0,e,e),a.setTransform(y,0,0,y,0,0);let p=t.layers,b=Ze[r]||Ze.temperate,g=x=>x.type===3&&x.geom?ut(x.geom):null;if(p.landcover)for(let x of p.landcover.features){let d=g(x);if(!d)continue;let L=x.props.class,T=x.props.subclass,O=ie[T]!==void 0?ie[T]:ie[L];if((L==="farmland"||O===null)&&(O=b[Math.floor(nt(x.id||d[0].outer[0],d[0].outer[1],s)*b.length)]),O||(O="#86a35a"),at(a,d),a.fillStyle=O,a.fill("evenodd"),L==="farmland"){a.save(),a.clip("evenodd"),a.globalAlpha=.08,a.strokeStyle="#000",a.lineWidth=2.2*l;let W=nt(x.id||1,3)*Math.PI,F=Math.cos(W),E=Math.sin(W),P=d[0].outer,w=1/0,c=1/0,h=-1/0,M=-1/0;for(let S=0;S<P.length;S+=2)w=Math.min(w,P[S]),h=Math.max(h,P[S]),c=Math.min(c,P[S+1]),M=Math.max(M,P[S+1]);let z=(w+h)/2,v=(c+M)/2,_=Math.hypot(h-w,M-c)/2+1;a.beginPath();for(let S=-_;S<_;S+=9*l)a.moveTo(z+F*-_-E*S,v+E*-_+F*S),a.lineTo(z+F*_-E*S,v+E*_+F*S);a.stroke(),a.restore(),a.globalAlpha=1}}if(p.landuse)for(let x of p.landuse.features){let d=g(x);if(!d)continue;let L=Hn[x.props.class];L&&(at(a,d),a.fillStyle=L,a.fill("evenodd"))}if(p.park)for(let x of p.park.features){let d=g(x);d&&(at(a,d),a.fillStyle=x.props.class==="national_park"||x.props.class==="nature_reserve"?"rgba(80,120,60,0.15)":"#7da55c",a.fill("evenodd"))}if(p.aeroway)for(let x of p.aeroway.features)if(x.type===3){let d=g(x);if(!d)continue;at(a,d),a.fillStyle=x.props.class==="aerodrome"?"#97a874":"#707274",a.fill("evenodd")}else x.type===2&&(yt(a,x.geom),a.strokeStyle="#6a6c6e",a.lineWidth=(x.props.class==="runway"?45:22)*l,a.lineCap="butt",a.stroke());a.setTransform(1,0,0,1,0,0),a.globalCompositeOperation="overlay",a.globalAlpha=.35;let u=a.createPattern(Pn(),"repeat");if(a.fillStyle=u,a.save(),a.scale(e/512,e/512),a.fillRect(0,0,512,512),a.restore(),a.globalAlpha=.25,a.save(),a.scale(e/2048,e/2048),a.fillRect(0,0,2048,2048),a.restore(),a.globalAlpha=1,a.globalCompositeOperation="source-over",a.setTransform(y,0,0,y,0,0),p.water)for(let x of p.water.features){let d=g(x);d&&x.props.brunnel!=="tunnel"&&(at(a,d),a.fillStyle="#3c6a86",a.fill("evenodd"),a.strokeStyle="rgba(200,190,160,0.5)",a.lineWidth=1.5*l,a.stroke())}if(p.waterway){a.lineCap="round",a.lineJoin="round";for(let x of p.waterway.features){if(x.type!==2||x.props.brunnel==="tunnel")continue;let d=x.props.class,L=d==="river"?14:d==="canal"?10:d==="stream"?3:1.6;yt(a,x.geom),a.strokeStyle="#3c6a86",a.lineWidth=L*l,a.stroke()}}if(p.building){a.fillStyle="rgba(40,38,35,0.45)",a.strokeStyle="rgba(40,38,35,0.25)",a.lineWidth=2.5*l;for(let x of p.building.features){let d=g(x);d&&(at(a,d),a.fill("evenodd"),a.stroke())}}a.lineCap="butt";for(let x of t.rails)yt(a,x.parts),a.strokeStyle="#6a625a",a.lineWidth=3.2*l,a.stroke(),a.strokeStyle="#8e8a86",a.lineWidth=.6*l,a.setLineDash([.4*l,.6*l]),a.stroke(),a.setLineDash([]);a.lineCap="round",a.lineJoin="round";let m=t.roads.filter(x=>x.brunnel!=="tunnel"&&x.brunnel!=="bridge").sort((x,d)=>(x.prof?x.prof.rank:0)-(d.prof?d.prof.rank:0));for(let x of m){if(!x.prof){x.props.class==="path"?(yt(a,x.parts),a.strokeStyle="rgba(190,175,140,0.9)",a.lineWidth=1.6*l,a.stroke()):x.props.class==="pier"&&(yt(a,x.parts),a.strokeStyle="#9b9488",a.lineWidth=5*l,a.stroke());continue}yt(a,x.parts),a.strokeStyle=x.prof.slot===5?"#9f8a66":"#4b4d50",a.lineWidth=(x.prof.width+1.2)*l,a.stroke()}return f}function Ve(t,e,n){let s=new OffscreenCanvas(256,256).getContext("2d",{willReadFrequently:!0});s.setTransform(256/e,0,0,256/e,0,0);let i=t.layers,f=1/n,a=!1;if(i.landcover)for(let p of i.landcover.features)p.type!==3||!p.geom||p.props.class!=="wood"&&p.props.class!=="forest"||(at(s,ut(p.geom)),s.fillStyle="#fff",s.fill("evenodd"),a=!0);if(i.park)for(let p of i.park.features)p.type!==3||!p.geom||p.props.class==="national_park"||p.props.class==="nature_reserve"||p.props.class==="protected_area"||(at(s,ut(p.geom)),s.fillStyle="rgba(255,255,255,0.25)",s.fill("evenodd"),a=!0);if(i.landuse)for(let p of i.landuse.features)p.type!==3||!p.geom||p.props.class!=="cemetery"||(at(s,ut(p.geom)),s.fillStyle="rgba(255,255,255,0.3)",s.fill("evenodd"),a=!0);if(!a)return null;s.globalCompositeOperation="destination-out",s.lineCap="round";for(let p of t.roads)yt(s,p.parts),s.strokeStyle="#000",s.lineWidth=((p.prof?p.prof.width:2)+5)*f,s.stroke();for(let p of t.rails)yt(s,p.parts),s.lineWidth=8*f,s.stroke();if(i.building)for(let p of i.building.features)p.type===3&&p.geom&&(at(s,ut(p.geom)),s.fillStyle="#000",s.fill("evenodd"),s.lineWidth=3*f,s.stroke());if(i.water)for(let p of i.water.features)p.type===3&&p.geom&&(at(s,ut(p.geom)),s.fill("evenodd"));let y=s.getImageData(0,0,256,256).data,l=new Uint8Array(256*256);for(let p=0;p<l.length;p++)l[p]=y[p*4+3];return{S:256,data:l}}var Pt=new Set,ae=!1;function xe(t,e,n=2){let o=e&&e.length,r=o?e[0]*n:t.length;Pt.size&&Pt.clear();let s=Ye(t,0,r,n,!0),i=[];if(!s||s.next===s.prev)return i;let f=0,a=0,y=0;if(o&&(s=jn(t,e,s,n)),t.length>80*n){f=t[0],a=t[1];let l=f,p=a;for(let b=n;b<r;b+=n){let g=t[b],u=t[b+1];g<f&&(f=g),u<a&&(a=u),g>l&&(l=g),u>p&&(p=u)}y=Math.max(l-f,p-a),y=y!==0?32767/y:0}return ce(s,i,f,a,y),i}function Ye(t,e,n,o,r){let s=null;if(r===oo(t,e,n,o)>0)for(let i=e;i<n;i+=o)s=Ke(i/o|0,t[i],t[i+1],s);else for(let i=n-o;i>=e;i-=o)s=Ke(i/o|0,t[i],t[i+1],s);return s&&Bt(s,s.next)&&(Nt(s),s=s.next),s}function bt(t,e=t){let n=e===t,o=t,r;do r=!1,o!==o.next&&(Pt.size===0||!Pt.has(o))&&(Bt(o,o.next)||K(o.prev,o,o.next)===0)?((n||o===e)&&(e=o.prev),ae=!0,Nt(o),o=o.prev,r=!0):(n||o!==e)&&(o=o.next,r=!n);while(r||o!==e);return e}function ce(t,e,n,o,r){r&&qn(t,n,o,r);let s=t,i=!1;for(;t.prev!==t.next;){let f=t.prev,a=t.next;if(K(f,t,a)<0&&(r?Un(t,n,o,r):Bn(t))){e.push(f.i,t.i,a.i),Nt(t),t=a,s=a;continue}if(t=a,t===s){if(ae=!1,t=bt(t),ae){s=t;continue}if(!i){t=Nn(t,e),s=t,i=!0;continue}Zn(t,e,n,o,r);break}}}function Bn(t){let e=t.prev,n=t,o=t.next,r=e.x,s=n.x,i=o.x,f=e.y,a=n.y,y=o.y,l=Math.min(r,s,i),p=Math.min(f,a,y),b=Math.max(r,s,i),g=Math.max(f,a,y),u=o.next;for(;u!==e;){if(u.x>=l&&u.x<=b&&u.y>=p&&u.y<=g&&!(r===u.x&&f===u.y)&&$t(r,f,s,a,i,y,u.x,u.y)&&K(u.prev,u,u.next)>=0)return!1;u=u.next}return!0}function Un(t,e,n,o){let r=t.prev,s=t,i=t.next,f=r.x,a=s.x,y=i.x,l=r.y,p=s.y,b=i.y,g=Math.min(f,a,y),u=Math.min(l,p,b),m=Math.max(f,a,y),x=Math.max(l,p,b),d=he(g,u,e,n,o),L=he(m,x,e,n,o),T=t.prevZ;for(;T&&T.z>=d;){if(T.x>=g&&T.x<=m&&T.y>=u&&T.y<=x&&T!==i&&!(f===T.x&&l===T.y)&&$t(f,l,a,p,y,b,T.x,T.y)&&K(T.prev,T,T.next)>=0)return!1;T=T.prevZ}let O=t.nextZ;for(;O&&O.z<=L;){if(O.x>=g&&O.x<=m&&O.y>=u&&O.y<=x&&O!==i&&!(f===O.x&&l===O.y)&&$t(f,l,a,p,y,b,O.x,O.y)&&K(O.prev,O,O.next)>=0)return!1;O=O.nextZ}return!0}function Nn(t,e){let n=t,o=!1;do{let r=n.prev,s=n.next.next;Qe(r,n,n.next,s,!1)&&Ut(r,s)&&Ut(s,r)&&(e.push(r.i,n.i,s.i),Nt(n),Nt(n.next),n=t=s,o=!0),n=n.next}while(n!==t);return o?bt(n):n}function Zn(t,e,n,o,r){let s=t;do{let i=s.next.next;for(;i!==s.prev;){if(s.i!==i.i&&to(s,i)){let f=$e(s,i);s=bt(s,s.next),f=bt(f,f.next),ce(s,e,n,o,r),ce(f,e,n,o,r);return}i=i.next}s=s.next}while(s!==t)}var le=!1;function jn(t,e,n,o){let r=[];for(let s=0,i=e.length;s<i;s++){let f=e[s]*o,a=s<i-1?e[s+1]*o:t.length,y=Ye(t,f,a,o,!1);y===y.next&&Pt.add(y),r.push($n(y))}r.sort(Vn),Xn(t.length/o,e.length),qe(n,n),le=!0;for(let s=0;s<r.length;s++)n=Jn(r[s],n);return le=!1,bt(n)}function Vn(t,e){return t.x-e.x||t.y-e.y||(t.next.y-t.y)/(t.next.x-t.x)-(e.next.y-e.y)/(e.next.x-e.x)}function Jn(t,e){let n=Yn(t,e);if(!n)return e;let o=$e(n,t),r=o.next;return qe(n,r.next),bt(o,o.next),bt(n,n.next)}var Ge=16,J=new Float64Array(0),Qt=0,fe=[],ue=[];function Xn(t,e){let n=Math.ceil((t+2*e)/Ge)+e+2;J.length<n*4&&(J=new Float64Array(n*4)),Qt=0}function qe(t,e){let n=t;do{let o=Qt++;fe[o]=n;let r=n.x,s=n.y,i=n.x,f=n.y,a=0;do{let l=n.next;n.z=o,l.x<r&&(r=l.x),l.x>i&&(i=l.x),l.y<s&&(s=l.y),l.y>f&&(f=l.y),n=l}while(++a<Ge&&n!==e);ue[o]=n;let y=o*4;J[y]=r,J[y+1]=s,J[y+2]=i,J[y+3]=f}while(n!==e)}function Kn(t,e){let n=t.z*4;e.x<J[n]&&(J[n]=e.x),e.y<J[n+1]&&(J[n+1]=e.y),e.x>J[n+2]&&(J[n+2]=e.x),e.y>J[n+3]&&(J[n+3]=e.y)}function Je(t){let e=ue[t];for(;e.prev.next!==e;)e=e.next;return ue[t]=e,e}function Xe(t){let e=fe[t];for(;e.prev.next!==e;)e=e.next;return fe[t]=e,e}function Yn(t,e){let n=e,o=t.x,r=t.y,s=-1/0,i;if(Bt(t,n))return n;for(let b=0,g=0;b<Qt;b++,g+=4){if(r<J[g+1]||r>J[g+3]||J[g]>o||J[g+2]<=s)continue;let u=Je(b);n=Xe(b);do{if(n.prev.next===n){if(Bt(t,n.next))return n.next;if(r<=n.y&&r>=n.next.y&&n.next.y!==n.y){let m=n.x+(r-n.y)*(n.next.x-n.x)/(n.next.y-n.y);if(m<=o&&m>s&&(s=m,i=n.x<n.next.x?n:n.next,m===o))return i}}n=n.next}while(n!==u)}if(!i)return null;let f=i.x,a=i.y,y=Math.min(r,a),l=Math.max(r,a),p=1/0;for(let b=0,g=0;b<Qt;b++,g+=4){if(J[g+2]<f||J[g]>o||J[g+3]<y||J[g+1]>l)continue;let u=Je(b);n=Xe(b);do{if(n.prev.next===n&&o>=n.x&&n.x>=f&&o!==n.x&&$t(r<a?o:s,r,f,a,r<a?s:o,r,n.x,n.y)){let m=Math.abs(r-n.y)/(o-n.x);(Ut(n,t)||n.y===r&&n.next.y===r&&n.next.x>o)&&(m<p||m===p&&(n.x>i.x||n.x===i.x&&Gn(i,n)))&&(i=n,p=m)}n=n.next}while(n!==u)}return i}function Gn(t,e){return K(t.prev,t,e.prev)<0&&K(e.next,t,t.next)<0}var ot=[],_t=[],Mt=new Uint32Array(0),Et=new Uint32Array(0),Ht=new Uint32Array(256);function qn(t,e,n,o){let r=t,s=0;do r.z=he(r.x,r.y,e,n,o),ot[s++]=r,r=r.next;while(r!==t);Qn(s);let i=null;for(let f=0;f<s;f++){let a=ot[f];a.prevZ=i,i&&(i.nextZ=a),i=a}i.nextZ=null,ot.fill(null,0,s),_t.fill(null,0,s)}function Qn(t){if(t<=32){for(let e=1;e<t;e++){let n=ot[e],o=n.z,r=e-1;for(;r>=0&&ot[r].z>o;)ot[r+1]=ot[r],r--;ot[r+1]=n}return}Mt.length<t&&(Mt=new Uint32Array(t),Et=new Uint32Array(t),_t=new Array(t));for(let e=0;e<t;e++)Mt[e]=ot[e].z;Gt(t,ot,Mt,_t,Et,0),Gt(t,_t,Et,ot,Mt,8),Gt(t,ot,Mt,_t,Et,16),Gt(t,_t,Et,ot,Mt,24)}function Gt(t,e,n,o,r,s){Ht.fill(0);for(let f=0;f<t;f++)Ht[n[f]>>>s&255]++;let i=0;for(let f=0;f<256;f++){let a=Ht[f];Ht[f]=i,i+=a}for(let f=0;f<t;f++){let a=n[f],y=Ht[a>>>s&255]++;o[y]=e[f],r[y]=a}}function he(t,e,n,o,r){return t=(t-n)*r|0,e=(e-o)*r|0,t=(t|t<<8)&16711935,t=(t|t<<4)&252645135,t=(t|t<<2)&858993459,t=(t|t<<1)&1431655765,e=(e|e<<8)&16711935,e=(e|e<<4)&252645135,e=(e|e<<2)&858993459,e=(e|e<<1)&1431655765,t|e<<1}function $n(t){let e=t,n=t;do(e.x<n.x||e.x===n.x&&e.y<n.y)&&(n=e),e=e.next;while(e!==t);return n}function $t(t,e,n,o,r,s,i,f){return(r-i)*(e-f)>=(t-i)*(s-f)&&(t-i)*(o-f)>=(n-i)*(e-f)&&(n-i)*(s-f)>=(r-i)*(o-f)}function to(t,e){let n=Bt(t,e)&&K(t.prev,t,t.next)>0&&K(e.prev,e,e.next)>0;return t.next.i!==e.i&&(n||Ut(t,e)&&Ut(e,t)&&(K(t.prev,t,e.prev)!==0||K(t,e.prev,e)!==0))&&!eo(t,e)&&(n||no(t,e))}function K(t,e,n){return(e.y-t.y)*(n.x-e.x)-(e.x-t.x)*(n.y-e.y)}function Bt(t,e){return t.x===e.x&&t.y===e.y}function Qe(t,e,n,o,r=!0){let s=K(t,e,n),i=K(t,e,o),f=K(n,o,t),a=K(n,o,e);return(s>0&&i<0||s<0&&i>0)&&(f>0&&a<0||f<0&&a>0)?!0:r?!!(s===0&&qt(t,n,e)||i===0&&qt(t,o,e)||f===0&&qt(n,t,o)||a===0&&qt(n,e,o)):!1}function qt(t,e,n){return e.x<=Math.max(t.x,n.x)&&e.x>=Math.min(t.x,n.x)&&e.y<=Math.max(t.y,n.y)&&e.y>=Math.min(t.y,n.y)}function eo(t,e){let n=Math.min(t.x,e.x),o=Math.max(t.x,e.x),r=Math.min(t.y,e.y),s=Math.max(t.y,e.y),i=t;do{let f=i.next;if(i.x>o&&f.x>o||i.x<n&&f.x<n||i.y>s&&f.y>s||i.y<r&&f.y<r){i=f;continue}if(i.i!==t.i&&f.i!==t.i&&i.i!==e.i&&f.i!==e.i&&Qe(i,f,t,e))return!0;i=f}while(i!==t);return!1}function Ut(t,e){return K(t.prev,t,t.next)<0?K(t,e,t.next)>=0&&K(t,t.prev,e)>=0:K(t,e,t.prev)<0||K(t,t.next,e)<0}function no(t,e){let n=t,o=!1,r=(t.x+e.x)/2,s=(t.y+e.y)/2;do{let i=n.next;n.y>s!=i.y>s&&r<(i.x-n.x)*(s-n.y)/(i.y-n.y)+n.x&&(o=!o),n=i}while(n!==t);return o}function $e(t,e){let n=pe(t.i,t.x,t.y),o=pe(e.i,e.x,e.y),r=t.next,s=e.prev;return t.next=e,e.prev=t,n.next=r,r.prev=n,o.next=n,n.prev=o,s.next=o,o.prev=s,o}function Ke(t,e,n,o){let r=pe(t,e,n);return o?(r.next=o.next,r.prev=o,o.next.prev=r,o.next=r):(r.prev=r,r.next=r),r}function Nt(t){t.next.prev=t.prev,t.prev.next=t.next,t.prevZ&&(t.prevZ.nextZ=t.nextZ),t.nextZ&&(t.nextZ.prevZ=t.prevZ),le&&Kn(t.prev,t.next)}function pe(t,e,n){return{i:t,x:e,y:n,prev:null,next:null,z:0,prevZ:null,nextZ:null}}function oo(t,e,n,o){let r=0;for(let s=e,i=n-o;s<n;s+=o)r+=(t[i]-t[s])*(t[s+1]+t[i+1]),i=s;return r}var tn=["#e9e3d8","#dcd5c8","#cfc7b9","#c2baac","#e6dccb","#cbc4bb","#aaa49c","#d8cebf","#efe9df","#bdb3a3"],en=["#9a4e3b","#8c4535","#a45c46","#7d3e31","#b06a52","#8a5040"],nn=["#8ea2b4","#a6b3be","#6e8395","#c0c8ce","#9aa6ae","#7c8c99"],on=["#e3d2b3","#d9c4a0","#ecdfc6","#cdb894","#e8e0d0"],sn=["#8b3a2b","#7a3b2e","#5d4037","#9a4a35","#4f4f55","#6b6b6b","#3f4248"],rn=["#7d7b78","#8c8a86","#5f5e5c","#9a9690","#6e6c69"],wt=t=>Re(t);function so(t){let e=null,n=t.length;for(let T=0;T<n;T++){let O=t[T],W=t[(T+1)%n],F=W[0]-O[0],E=W[1]-O[1],P=Math.hypot(F,E);if(P<.5)continue;F/=P,E/=P;let w=1/0,c=-1/0,h=1/0,M=-1/0;for(let v of t){let _=v[0]*F+v[1]*E,S=-v[0]*E+v[1]*F;w=Math.min(w,_),c=Math.max(c,_),h=Math.min(h,S),M=Math.max(M,S)}let z=(c-w)*(M-h);(!e||z<e.area)&&(e={area:z,ax:F,az:E,mn0:w,mx0:c,mn1:h,mx1:M})}if(!e)return null;let{ax:o,az:r,mn0:s,mx0:i,mn1:f,mx1:a}=e,y=(s+i)/2,l=(f+a)/2,p=(i-s)/2,b=(a-f)/2,g=o,u=r,m=-r,x=o;if(b>p){let T=p;p=b,b=T;let O=g,W=u;g=m,u=x,m=O,x=W}let d=y*o-l*r,L=y*r+l*o;return{area:e.area,cx:d,cz:L,ux:g,uz:u,wx:m,wz:x,hl:p,hw:b}}function Zt(t,e,n,o,r){let s=0,i=0,f=0;for(let u=0;u<e.length;u++){let m=e[u],x=e[(u+1)%e.length];s+=(m[1]-x[1])*(m[2]+x[2]),i+=(m[2]-x[2])*(m[0]+x[0]),f+=(m[0]-x[0])*(m[1]+x[1])}let a=Math.hypot(s,i,f)||1;s/=a,i/=a,f/=a;let y=0,l=0,p=0;for(let u of e)y+=u[0],l+=u[1],p+=u[2];y/=e.length,l/=e.length,p/=e.length;let b=(y-o[0])*s+(l-o[1])*i+(p-o[2])*f<0;b&&(s=-s,i=-i,f=-f);let g=e.map((u,m)=>t.v(u[0],u[1],u[2],s,i,f,r?r[m][0]:.02,r?r[m][1]:.02,n[0],n[1],n[2]));for(let u=1;u<g.length-1;u++)b?t.tri(g[0],g[u+1],g[u]):t.tri(g[0],g[u],g[u+1])}function an(t,e,n,o,r,s){let i=new dt,f=t.layers.building,a=[],y=[],l=[],p=0;if(!f)return{mesh:null,count:p,coll:null};let b=r.brick?.55:.12;for(let g of f.features){if(g.type!==3||!g.geom)continue;let u=g.props;if(u.hide_3d===!0||u.hide_3d==="true")continue;let m=ut(g.geom);for(let x of m){let d=x.outer,L=0,T=0,O=d.length/2;for(let R=0;R<d.length;R+=2)L+=d[R],T+=d[R+1];if(L/=O,T/=O,L<0||L>=e||T<0||T>=e)continue;let W=x.area*n*n;if(W<6)continue;p++;let F=typeof u.render_height=="number"?u.render_height:6,E=typeof u.render_min_height=="number"?u.render_min_height:0;if(F<=E)continue;F>900&&(F=900);let P=nt(g.id||0,Math.round(L),Math.round(T)),w=1/0,c=Math.max(2,Math.floor(d.length/24)*2);for(let R=0;R<d.length;R+=c)w=Math.min(w,o(d[R]*n,d[R+1]*n));w=Math.min(w,o(L*n,T*n))-.2;let h,M=wt(u.colour);M&&u.colour.toLowerCase()!=="#d9d0c9"&&u.colour.toLowerCase()!=="#d6d6d6"?h=M:F>34?h=wt(nn[Math.floor(P*nn.length)]):r.arid?h=wt(on[Math.floor(P*on.length)]):nt(g.id||1,77)<b?h=wt(en[Math.floor(P*en.length)]):h=wt(tn[Math.floor(P*tn.length)]);let z=.92+nt(g.id||2,5)*.16;h=h.map(R=>Math.min(1,R*z));let v=Math.floor(P*4)*3,_=[L*n,w-1,T*n];if(E<2.5&&F>2){y.push(a.length/2);for(let R=0;R<d.length;R+=2)a.push(d[R]*n,d[R+1]*n);l.push(w+E,w+F)}let S=[];for(let R=0;R<d.length;R+=2)S.push([d[R]*n,d[R+1]*n]);if(x.holes.length===0&&E===0&&W>30&&W<420&&F<=13&&O>=4&&O<=10&&!r.arid&&nt(g.id||3,11)<.88){let R=so(S);if(R&&W/R.area>.82&&R.hw>2.5){let U=Math.min(4.5,R.hw*(.75+nt(g.id||4,9)*.35)),B=w+Math.max(2.8,F-(typeof u.render_height=="number"&&F>6?U*.5:0)),V=B+U,X=nt(g.id||5,13)<.3?R.hw:0,{cx:G,cz:Q,ux:tt,uz:st,wx:rt,wz:ct,hl:et,hw:mt}=R,vt=[[-et,-mt],[et,-mt],[et,mt],[-et,mt]].map(([ft,it])=>[G+tt*ft+rt*it,Q+st*ft+ct*it]),zt=[G-tt*(et-X),V,Q-st*(et-X)],Ot=[G+tt*(et-X),V,Q+st*(et-X)],kt=wt(sn[Math.floor(nt(g.id||6,17)*sn.length)]),jt=w-1.2,Rt=v;for(let ft=0;ft<4;ft++){let it=vt[ft],At=vt[(ft+1)%4],te=Math.hypot(At[0]-it[0],At[1]-it[1]),un=[[Rt/12,0],[(Rt+te)/12,0],[(Rt+te)/12,(B-w)/12.8],[Rt/12,(B-w)/12.8]];Zt(i,[[it[0],jt,it[1]],[At[0],jt,At[1]],[At[0],B,At[1]],[it[0],B,it[1]]],h,_,un),Rt+=te}let ht=vt.map(([ft,it])=>[ft,B,it]);Zt(i,[ht[0],ht[1],Ot,zt],kt,_),Zt(i,[ht[2],ht[3],zt,Ot],kt,_);let de=X?kt:h;Zt(i,[ht[1],ht[2],Ot],de,_,X?null:[[.25,(B-w)/12.8],[.5,(B-w)/12.8],[.375,(V-w)/12.8]]),Zt(i,[ht[3],ht[0],zt],de,_,X?null:[[.25,(B-w)/12.8],[.5,(B-w)/12.8],[.375,(V-w)/12.8]]);continue}}let I=E>0?w+E:w-1.2,C=w+F,A=(I-w)/12.8,k=(C-w)/12.8;for(let R of[d,...x.holes]){let U=v,B=R.length/2;for(let V=0;V<B;V++){let X=(V+1)%B,G=R[V*2]*n,Q=R[V*2+1]*n,tt=R[X*2]*n,st=R[X*2+1]*n,rt=Math.hypot(tt-G,st-Q);if(rt<.01)continue;let ct=st-Q,et=-(tt-G);ct/=rt,et/=rt;let mt=U/12,vt=(U+rt)/12,zt=i.v(G,I,Q,ct,0,et,mt,A,h[0],h[1],h[2]),Ot=i.v(tt,I,st,ct,0,et,vt,A,h[0],h[1],h[2]),kt=i.v(tt,C,st,ct,0,et,vt,k,h[0],h[1],h[2]),jt=i.v(G,C,Q,ct,0,et,mt,k,h[0],h[1],h[2]);i.i.push(zt,kt,Ot,zt,jt,kt),U+=rt}}let D=wt(rn[Math.floor(nt(g.id||7,19)*rn.length)]).map(R=>R*(.9+P*.2)),H=[],j=[];for(let R=0;R<d.length;R++)H.push(d[R]*n);for(let R of x.holes){j.push(H.length/2);for(let U=0;U<R.length;U++)H.push(R[U]*n)}let Z=xe(H,j.length?j:null,2),Y=i.count;for(let R=0;R<H.length;R+=2)i.v(H[R],C,H[R+1],0,1,0,.02,.02,D[0],D[1],D[2]);for(let R=0;R<Z.length;R+=3){let U=Z[R],B=Z[R+1],V=Z[R+2],X=H[U*2],G=H[U*2+1],Q=H[B*2],tt=H[B*2+1],st=H[V*2],rt=H[V*2+1];(st-X)*(tt-G)-(Q-X)*(rt-G)>0?i.tri(Y+U,Y+B,Y+V):i.tri(Y+U,Y+V,Y+B)}if(F>9&&W>150){let R=d.length/2;for(let U=0;U<R;U++){let B=(U+1)%R,V=d[U*2]*n,X=d[U*2+1]*n,G=d[B*2]*n,Q=d[B*2+1]*n;i.wall(V,X,G,Q,C,C+.8,C,C+.8,h.map(tt=>tt*.85),.02,.02,0)}}}}return{mesh:i.out(!0,!0),count:p,coll:a.length?{pts:new Float32Array(a),off:new Uint32Array(y),h:new Float32Array(l)}:null}}async function cn(t){let{x:e,y:n,s:o,opts:r}=t,s=await Tt(e,n),i=s.extent,f=N/i*o,a=e*N,y=n*N,l=Me(a+N/2,y+N/2),p=be(l.lon,l.lat),b=we(l.lon,l.lat),g={brick:l.lat>51.3&&l.lat<57.8&&l.lon>3.5&&l.lon<14.8||l.lat>50&&l.lat<56&&l.lon>-6&&l.lon<1.8,arid:b!=="temperate"&&b!=="arctic"},u=N*.05;if(await It(a-u,y-u,a+N+u,y+N+u),t.cancelled&&t.cancelled())return null;let m=ve(e*92821+n*31337),x=await Oe(e,n,s,o);if(t.cancelled&&t.cancelled())return null;let d=0;s.layers.building&&(d=s.layers.building.features.length);let L=(N*o/1e3)**2,T=Math.max(0,Math.min(1,Math.log10(1+d/L)/3.1)),{edges:O}=We(s,e,n,o,x,p,T),W=Pe(e,n,o,r.terrainN||96,O),F=(I,C)=>Be(W,I,C),E=Ee(O,p,T,(I,C)=>xt(a+I/o,y+C/o),m);for(let I=0;I<E.lamps.length;I+=4)E.lamps[I+1]=Math.max(E.lamps[I+1]-.15,F(E.lamps[I],E.lamps[I+2]));let P=an(s,i,f,F,g,m),w=r.texSize||1024,h=je(s,w,i,f,b,e,n).transferToImageBitmap(),M=null,z=Ve(s,i,f);if(z&&r.trees!==!1){let I=z.S,C=0;for(let Z=0;Z<z.data.length;Z++)C+=z.data[Z];let A=C/255/(I*I)*(N*o)**2,k=Math.min(r.maxTrees||3500,Math.floor(A/110)),D=[],H=Math.abs(l.lat)>55?.7:Math.abs(l.lat)>45?.45:.15,j=0;for(;D.length/5<k&&j++<k*4;){let Z=m(),Y=m(),R=z.data[Math.min(I-1,Math.floor(Y*I))*I+Math.min(I-1,Math.floor(Z*I))];if(R===0||m()*255>R)continue;let U=Z*N*o,B=Y*N*o,V=m()<H?1:0;D.push(U,F(U,B)-.3,B,.75+m()*.6,V)}M=new Float32Array(D)}let v=[];if(s.layers.place)for(let I of s.layers.place.features){if(I.type!==1||!I.geom)continue;let C=I.props,A=C["name:de"]||C.name_de||C.name;A&&v.push({name:A,cls:C.class,rank:C.rank||99,x:I.geom[0][0]*f,z:I.geom[0][1]*f})}let _=[];if(s.layers.transportation_name)for(let I of s.layers.transportation_name.features){if(I.type!==2||!I.geom)continue;let C=I.props,A=[C.ref,C["name:de"]||C.name_de||C.name].filter(Boolean).join(" \\xB7 ");if(A)for(let k of I.geom){let D=new Float32Array(k.length);for(let H=0;H<k.length;H++)D[H]=k[H]*f;_.push({label:A,cls:C.class,ref:C.ref||"",name:C["name:de"]||C.name_de||C.name||"",pts:D})}}let S={x:e,y:n,s:o,lht:p,biome:b,urban:T,buildingCount:d,terrain:Ue(W,O),heights:W.heights,N:W.N,cs:W.cs,size:W.size,ground:h,road:E.road,struct:E.struct,lights:E.lights,lamps:E.lamps,buildings:P.mesh,coll:P.coll,trees:M,places:v,names:_,edges:He(O)};return{result:S,transfer:Xt(S)}}var St=new Set,ln=Promise.resolve(),fn=0;self.onmessage=t=>{let e=t.data;if(e.type==="init")ke(e.tileUrl),Le(e.demUrl),self.postMessage({type:"ready"});else if(e.type==="cancel")St.add(e.id);else if(e.type==="build"){fn++,Tt(e.x,e.y).catch(()=>{}),It(e.x*N,e.y*N,(e.x+1)*N,(e.y+1)*N).catch(()=>{});let n=async()=>{if(St.has(e.id)){St.delete(e.id),self.postMessage({type:"cancelled",id:e.id});return}try{e.cancelled=()=>St.has(e.id);let o=await cn(e);if(!o||St.has(e.id)){St.delete(e.id),self.postMessage({type:"cancelled",id:e.id});return}self.postMessage({type:"built",id:e.id,result:o.result},o.transfer)}catch(o){console.error(o),self.postMessage({type:"error",id:e.id,error:String(o&&o.message||o)})}};ln=ln.then(n,n).finally(()=>{fn--})}};})();
`;if(!n)throw new Error('Worker-Code fehlt (bitte mit "npm run build" bauen)');let i=URL.createObjectURL(new Blob([n],{type:"text/javascript"})),r=Math.max(2,Math.min(4,(navigator.hardwareConcurrency||4)-1));for(let a=0;a<r;a++){let o=new Worker(i);o.busy=0,o.onmessage=l=>this._onWorker(o,l.data),o.onerror=l=>console.error("Worker-Fehler",l),o.postMessage({type:"init",tileUrl:e,demUrl:t.dem||vg}),this.workers.push(o)}}_onWorker(t,e){if(e.type==="ready")return;let n=this.pending.get(e.id);if(!n)return;this.pending.delete(e.id),t.busy--;let i=this.tiles.get(n.key);if(!i||i.reqId!==e.id){e.result&&e.result.ground&&e.result.ground.close&&e.result.ground.close();return}e.type==="built"?this.ready.push({tile:i,data:e.result}):e.type==="error"?(i.state="error",i.retryAt=performance.now()+4e3,i.error=e.error,console.warn("Kachel-Fehler",n.key,e.error)):e.type==="cancelled"&&this.tiles.delete(n.key)}reset(t,e){for(let i of[...this.tiles.values()])this._unload(i);this.tiles.clear();for(let[i,r]of this.pending)r.worker.postMessage({type:"cancel",id:i});this.ready.length=0,this.generation++,this.s=Math.cos(e*pe),this.latRef=e;let n=tc(t,e);this.origin={x:Math.round(n.x*this.s),z:Math.round(n.y*this.s)},this.root.position.set(0,0,0)}fromLonLat(t,e){let n=tc(t,e);return{x:n.x*this.s,z:n.y*this.s}}toLonLat(t,e){return fu(t/this.s,e/this.s)}get tileW(){return du*this.s}rebase(t,e){this.origin={x:Math.round(t),z:Math.round(e)};for(let n of this.tiles.values())n.group&&n.group.position.set(n.ox-this.origin.x,0,n.oz-this.origin.z)}tileKey(t,e){return t+"/"+e}update(t,e){let n=this.tileW,i=this.settings.radius,r=Math.floor(t.x/n),a=Math.floor(t.z/n),o=new Map,l=(g,y,p)=>{let m=this.tileKey(g,y),x=o.get(m);(!x||x.pri>p)&&o.set(m,{tx:g,ty:y,pri:p})};for(let g=-i;g<=i;g++)for(let y=-i;y<=i;y++){let p=(r+y+.5)*n,m=(a+g+.5)*n;l(r+y,a+g,Math.hypot(p-t.x,m-t.z))}if(e&&Math.hypot(e.x,e.z)>15)for(let y of[6,12]){let p=t.x+e.x*y,m=t.z+e.z*y,x=Math.floor(p/n),M=Math.floor(m/n);for(let v=-1;v<=1;v++)for(let T=-1;T<=1;T++)Math.abs(x+T-r)>i+1||Math.abs(M+v-a)>i+1||l(x+T,M+v,Math.hypot((x+T+.5)*n-t.x,(M+v+.5)*n-t.z)*.7)}for(let g of[...this.tiles.values()])Math.max(Math.abs(g.x-r),Math.abs(g.y-a))>i+2&&!o.has(g.key)&&(g.state==="loading"&&this._cancel(g),this._unload(g),this.tiles.delete(g.key));let c=[...o.values()].filter(g=>{let y=this.tiles.get(this.tileKey(g.tx,g.ty));return!y||y.state==="error"&&performance.now()>y.retryAt}).sort((g,y)=>g.pri-y.pri),u=this.workers.length*2;for(let g of c){if(this.pending.size>=u)break;this._request(g.tx,g.ty)}let f=performance.now();for(this.ready.sort((g,y)=>Math.hypot(g.tile.x-r,g.tile.y-a)-Math.hypot(y.tile.x-r,y.tile.y-a));this.ready.length&&performance.now()-f<7;){let g=this.ready.shift();this.tiles.get(g.tile.key)===g.tile&&this._integrate(g.tile,g.data)}let d=0,h=0;for(let g of o.values()){h++;let y=this.tiles.get(this.tileKey(g.tx,g.ty));y&&y.state==="ready"&&d++}this.progress={loaded:d,total:h}}_request(t,e){let n=this.tileKey(t,e),i=this.reqId++,r=this.workers[0];for(let l of this.workers)l.busy<r.busy&&(r=l);r.busy++;let a=this.tiles.get(n)||{key:n,x:t,y:e};a.state="loading",a.reqId=i,this.tiles.set(n,a),this.pending.set(i,{key:n,worker:r});let o=this.settings.quality;r.postMessage({type:"build",id:i,x:t,y:e,s:this.s,opts:{terrainN:o.terrainN,texSize:o.texSize,trees:o.trees,maxTrees:o.maxTrees}})}_cancel(t){for(let[e,n]of this.pending)n.key===t.key&&n.worker.postMessage({type:"cancel",id:e})}isReadyAround(t,e,n=1){let i=this.tileW,r=Math.floor(t/i),a=Math.floor(e/i);for(let o=-n;o<=n;o++)for(let l=-n;l<=n;l++){let c=this.tiles.get(this.tileKey(r+l,a+o));if(!c||c.state!=="ready")return!1}return!0}_integrate(t,e){let n=new Ee;t.ox=t.x*this.tileW,t.oz=t.y*this.tileW,n.position.set(t.ox-this.origin.x,0,t.oz-this.origin.z),n.name="tile "+t.key;let i=this.settings.quality,r=new Ge(e.ground);r.flipY=!1,r.colorSpace=be,r.anisotropy=this.renderer.capabilities.getMaxAnisotropy(),r.generateMipmaps=!0,r.minFilter=hn,r.wrapS=r.wrapT=en,r.needsUpdate=!0;let a=new Re({map:r,roughness:1,metalness:0}),o=new Ft(ur(e.terrain),a);if(o.receiveShadow=!0,o.name="terrain",n.add(o),t.groundTex=r,t.groundMat=a,e.road){let l=new Ft(ur(e.road),this.mats.road);l.receiveShadow=!0,l.renderOrder=1,n.add(l)}if(e.struct){let l=new Ft(ur(e.struct),this.mats.struct);l.castShadow=i.shadows,l.receiveShadow=!0,n.add(l)}if(e.lights&&n.add(new Ft(ur(e.lights),this.mats.lights)),e.buildings){let l=new Ft(ur(e.buildings),this.mats.building);l.castShadow=i.shadows,l.receiveShadow=!0,n.add(l)}if(e.trees&&e.trees.length){let l=[0,0];for(let p=0;p<e.trees.length;p+=5)l[e.trees[p+4]]++;let c=l.map((p,m)=>{if(!p)return null;let x=new qn(this.treeGeos[m],this.mats.tree,p);return x.castShadow=i.shadows,x.receiveShadow=!1,x}),u=[0,0],f=new ne,d=new je,h=new U,g=new U,y=new U(0,1,0);for(let p=0;p<e.trees.length;p+=5){let m=e.trees[p+4];g.set(e.trees[p],e.trees[p+1],e.trees[p+2]);let x=e.trees[p+3]*(m===1?1.25:1.1);h.set(x,x*(.9+p%7*.04),x),d.setFromAxisAngle(y,p*2.399%6.283),f.compose(g,d,h),c[m].setMatrixAt(u[m]++,f)}for(let p of c)p&&(p.computeBoundingSphere(),n.add(p))}if(e.lamps&&e.lamps.length){let l=e.lamps.length/4,c=new qn(this.lampGeo,this.mats.lamp,l),u=new Float32Array(l*3),f=new ne,d=new je,h=new U(1,1,1),g=new U,y=new U(0,1,0);for(let x=0;x<l;x++){let M=e.lamps[x*4],v=e.lamps[x*4+1],T=e.lamps[x*4+2],w=e.lamps[x*4+3];g.set(M,v,T),d.setFromAxisAngle(y,w),f.compose(g,d,h),c.setMatrixAt(x,f),u[x*3]=M-Math.sin(w)*1.45,u[x*3+1]=v+7.2,u[x*3+2]=T-Math.cos(w)*1.45}c.computeBoundingSphere(),c.castShadow=!1,n.add(c);let p=new xe;p.setAttribute("position",new re(u,3)),p.computeBoundingSphere();let m=new Xn(p,this.mats.glow);m.renderOrder=5,m.name="glow",n.add(m),t.glowPos=u}this.root.add(n),t.group=n,t.heights=e.heights,t.N=e.N,t.cs=e.cs,t.size=e.size,t.lht=e.lht,t.urban=e.urban,t.biome=e.biome,t.places=e.places,t.names=e.names,t.state="ready",t.edges=this.graph.addTile(t,e.edges,t.ox,t.oz),t.segGrid=new mo(24);for(let l of t.edges){let c=l.width/2+2;for(let u=0;u<l.n-1;u++){let f=l.pts[u*3]-t.ox,d=l.pts[u*3+2]-t.oz,h=l.pts[u*3+3]-t.ox,g=l.pts[u*3+5]-t.oz;t.segGrid.add(Math.min(f,h)-c,Math.min(d,g)-c,Math.max(f,h)+c,Math.max(d,g)+c,{e:l,i:u})}}if(t.bGrid=new mo(20),e.coll){let{pts:l,off:c,h:u}=e.coll;for(let f=0;f<c.length;f++){let d=c[f],h=f+1<c.length?c[f+1]:l.length/2,g=1/0,y=1/0,p=-1/0,m=-1/0;for(let x=d;x<h;x++)g=Math.min(g,l[x*2]),p=Math.max(p,l[x*2]),y=Math.min(y,l[x*2+1]),m=Math.max(m,l[x*2+1]);(p-g)*(m-y)>25e4||t.bGrid.add(g,y,p,m,{s0:d,s1:h,pts:l,y0:u[f*2],y1:u[f*2+1]})}}for(let l of this.listeners.tileAdded)l(t)}_unload(t){if(t.group&&(this.root.remove(t.group),t.group.traverse(e=>{e.geometry&&e.geometry!==this.lampGeo&&!this.treeGeos.includes(e.geometry)&&e.geometry.dispose(),e.isInstancedMesh&&e.dispose()}),t.group=null),t.groundTex&&(t.groundTex.dispose(),t.groundTex.image&&t.groundTex.image.close&&t.groundTex.image.close(),t.groundTex=null),t.groundMat&&(t.groundMat.dispose(),t.groundMat=null),t.edges){for(let e of this.listeners.tileRemoved)e(t);this.graph.removeTile(t),t.edges=null}t.state="gone"}tileAt(t,e){let n=this.tileW,i=this.tiles.get(this.tileKey(Math.floor(t/n),Math.floor(e/n)));return i&&i.state==="ready"?i:null}terrainAt(t,e){let n=this.tileAt(t,e);if(!n)return null;let i=t-n.ox,r=e-n.oz,{heights:a,N:o,cs:l}=n,c=o+1,u=Math.max(0,Math.min(o-1e-6,i/l)),f=Math.max(0,Math.min(o-1e-6,r/l)),d=Math.floor(u),h=Math.floor(f),g=u-d,y=f-h,p=a[h*c+d],m=a[h*c+d+1],x=a[(h+1)*c+d],M=a[(h+1)*c+d+1];return g+y<=1?p+(m-p)*g+(x-p)*y:M+(x-M)*(1-g)+(m-M)*(1-y)}_segsNear(t,e,n){n.length=0;let i=this.tileW,r=new Set;for(let[a,o]of[[0,0],[-8,0],[8,0],[0,-8],[0,8]]){let l=this.tileAt(t+a,e+o);if(!l||r.has(l))continue;r.add(l);let c=l.segGrid.get(t-l.ox,e-l.oz);if(c)for(let u of c)n.push(u)}return n}groundAt(t,e,n,i={}){let r=this.terrainAt(t,e);if(i.h=r,i.edge=null,i.lateral=0,i.known=r!==null,i.seg=-1,i.t=0,i.terrain=r,r===null)return i;let a=this._segsNear(t,e,this._tmpSegs||(this._tmpSegs=[])),o=null,l=null,c=0,u=-1,f=0,d=(h,g,y,p,m)=>{if(o===null){o=h,l=g,c=y,u=p,f=m;return}let x=h<=n+1.3,M=o<=n+1.3;(x&&(!M||h>o)||!x&&!M&&h<o)&&(o=h,l=g,c=y,u=p,f=m)};for(let{e:h,i:g}of a){let y=h.pts,p=y[g*3],m=y[g*3+2],x=y[g*3+3],M=y[g*3+5],v=x-p,T=M-m,w=v*v+T*T,_=w>0?((t-p)*v+(e-m)*T)/w:0;_=_<0?0:_>1?1:_;let S=p+v*_-t,C=m+T*_-e,R=Math.hypot(S,C),I=h.width/2;if(R>I+.6)continue;let D=y[g*3+1]+(y[g*3+4]-y[g*3+1])*_,B=v*(e-m)-T*(t-p)>0?1:-1;d(D,h,R*B,g,_)}return d(r,null,0,-1,0),l&&l.brunnel!=="tunnel"&&l.brunnel!=="bridge"&&o<r-.5&&n>r-1&&(o=r,l=null),i.h=o,i.edge=l,i.lateral=c,i.seg=u,i.t=f,i}nearestRoad(t,e,n=400,i=null){let r=null;for(let a of this.tiles.values())if(!(a.state!=="ready"||!a.edges)&&!(t<a.ox-n||t>a.ox+a.size+n||e<a.oz-n||e>a.oz+a.size+n))for(let o of a.edges){if(i&&!i(o))continue;let l=o.pts;for(let c=0;c<o.n-1;c++){let u=l[c*3],f=l[c*3+2],d=l[c*3+3],h=l[c*3+5],g=d-u,y=h-f,p=g*g+y*y,m=p>0?((t-u)*g+(e-f)*y)/p:0;m=m<0?0:m>1?1:m;let x=Math.hypot(u+g*m-t,f+y*m-e);x<n&&(!r||x<r.dist)&&(r={e:o,seg:c,t:m,dist:x,along:o.cum[c]+(o.cum[c+1]-o.cum[c])*m})}}return r}collideBuildings(t,e,n,i){let r=this.tileAt(t,e);if(!r||!r.bGrid)return null;let a=r.bGrid.get(t-r.ox,e-r.oz);if(!a)return null;let o=t-r.ox,l=e-r.oz,c=null;for(let u of a){if(i<u.y0-1||i>u.y1+.5)continue;let{pts:f,s0:d,s1:h}=u,g=!1,y=1/0,p=0,m=0;for(let M=d,v=h-1;M<h;v=M++){let T=f[v*2],w=f[v*2+1],_=f[M*2],S=f[M*2+1];w>l!=S>l&&o<(_-T)*(l-w)/(S-w)+T&&(g=!g);let C=_-T,R=S-w,I=C*C+R*R,D=I>0?((o-T)*C+(l-w)*R)/I:0;D=D<0?0:D>1?1:D;let B=o-(T+C*D),P=l-(w+R*D),k=Math.hypot(B,P);if(k<y)if(y=k,k>1e-6)p=B/k,m=P/k;else{let q=Math.sqrt(I)||1;p=R/q,m=-C/q}}let x;if(g)x=y+n,p=-p,m=-m;else if(y<n)x=n-y;else continue;(!c||x>c.depth)&&(c={depth:x,nx:p,nz:m})}return c}placeName(t,e){let n=null,i=1/0,r={city:.25,town:.45,village:.8,suburb:.6,quarter:.9,hamlet:1.2,neighbourhood:1.1,isolated_dwelling:2};for(let a of this.tiles.values())if(!(a.state!=="ready"||!a.places))for(let o of a.places){let l=r[o.cls];if(l===void 0)continue;let c=Math.hypot(a.ox+o.x-t,a.oz+o.z-e)*l;c<i&&(i=c,n=o)}return n?n.name:""}roadName(t,e){let n=this.tileAt(t,e);if(!n||!n.names)return null;let i=t-n.ox,r=e-n.oz,a=null,o=25;for(let l of n.names){let c=l.pts;for(let u=0;u+3<c.length;u+=2){let f=c[u],d=c[u+1],h=c[u+2],g=c[u+3],y=h-f,p=g-d,m=y*y+p*p,x=m>0?((i-f)*y+(r-d)*p)/m:0;x=x<0?0:x>1?1:x;let M=Math.hypot(f+y*x-i,d+p*x-r);M<o&&(o=M,a=l)}}return a}setNight(t,e){this.night=t,this.mats.building.emissiveIntensity=t*1.6,this.mats.glow.opacity=Math.min(1,t*1.2)}setShadows(t){for(let e of this.tiles.values())e.group&&e.group.traverse(n=>{n.isMesh&&n.name!=="terrain"&&n.material!==this.mats.road&&n.material!==this.mats.lights&&(n.castShadow=t)})}dispose(){for(let t of this.workers)t.terminate()}};function $n(s){return t=>{if(t<=s[0][0])return s[0][1];for(let e=1;e<s.length;e++)if(t<=s[e][0]){let n=s[e-1],i=s[e],r=(t-n[0])/(i[0]-n[0]),a=r*r*(3-2*r);return n[1]+(i[1]-n[1])*a}return s[s.length-1][1]}}function ms({z0:s,z1:t,n:e=44,m:n=20,top:i,bottom:r,width:a,nTop:o=2.6,nBot:l=4,xOff:c=()=>0,color:u=[1,1,1],capStart:f=!0,capEnd:d=!0,cut:h=null}){let g=[],y=[],p=[];for(let T=0;T<=e;T++){let w=T/e,_=s+(t-s)*w,S=i(w),C=r(w),R=Math.max(.001,a(w)),I=(S+C)/2,D=Math.max(.001,(S-C)/2);for(let B=0;B<n;B++){let P=B/n*Math.PI*2-Math.PI/2,k=Math.cos(P),q=Math.sin(P),O=q>0?2/o:2/l,j=R*Math.sign(k)*Math.pow(Math.abs(k),O)+c(w),H=I+D*Math.sign(q)*Math.pow(Math.abs(q),q>0?2/o:2/l);h&&(H=Math.max(H,h(w))),g.push(j,H,_),y.push(...u)}}for(let T=0;T<e;T++)for(let w=0;w<n;w++){let _=T*n+w,S=T*n+(w+1)%n,C=(T+1)*n+w,R=(T+1)*n+(w+1)%n;p.push(_,C,S,S,C,R)}let m=(T,w)=>{let _=g.length/3,S=0,C=0,R=0;for(let I=0;I<n;I++)S+=g[(T+I)*3],C+=g[(T+I)*3+1],R+=g[(T+I)*3+2];g.push(S/n,C/n,R/n),y.push(...u);for(let I=0;I<n;I++){let D=T+I,B=T+(I+1)%n;w?p.push(_,B,D):p.push(_,D,B)}};f&&m(0,!1),d&&m(e*n,!0);let x=new xe;x.setAttribute("position",new he(g,3)),x.setAttribute("color",new he(y,3)),x.setIndex(p),x.computeVertexNormals();let M=x.attributes.normal,v=Math.floor(e/2)*n+Math.floor(n/4)*0;if(M.getY(v)>0){let T=x.index.array;for(let w=0;w<T.length;w+=3){let _=T[w+1];T[w+1]=T[w+2],T[w+2]=_}x.computeVertexNormals()}return x}function Dt(s,t,e,n,i,r,a,o=0){let l=new Me(s,t,e);return o&&l.rotateX(o),l.translate(n,i,r),un(l,a)}function un(s,t){let e=new vt(t),n=s.attributes.position.count,i=new Float32Array(n*3);for(let r=0;r<n;r++)i[r*3]=e.r,i[r*3+1]=e.g,i[r*3+2]=e.b;if(s.setAttribute("color",new re(i,3)),s.index===null){let r=[];for(let a=0;a<n;a++)r.push(a);s.setIndex(r)}return s}function wu(s,t,e="#b9bcc2",n=5){let i=new Ue(s,s,t,28,1);i.rotateZ(Math.PI/2),un(i,"#141414");let r=new Ti(s*.83,s*.13,6,28);r.rotateY(Math.PI/2),r.translate(t*.46,0,0),un(r,"#1d1d1d");let a=new Ue(s*.68,s*.68,t*.9,24,1,!0);a.rotateZ(Math.PI/2),un(a,"#2a2a2c");let o=new bi(s*.7,24);o.rotateY(Math.PI/2),o.translate(t*.47,0,0),un(o,"#222");let l=[i,r,a,o];for(let f=0;f<n;f++){let d=new Me(.05,s*1.28,s*.16);d.translate(t*.49,0,0),d.rotateX(f/n*Math.PI*2),l.push(un(d,e))}let c=new Ue(s*.16,s*.16,.06,12);c.rotateZ(Math.PI/2),c.translate(t*.5,0,0),l.push(un(c,e));let u=new Me(.06,s*.45,s*.35);return u.translate(t*.36,s*.32,0),{wheel:Ie(l),caliper:un(u,"#c21d1d")}}var ui={};function Tu(s){return ui.glass||(ui.glass=new In({color:724756,metalness:.1,roughness:.04,clearcoat:1,envMapIntensity:1.4}),ui.dark=new Re({color:789517,roughness:.6,metalness:.2}),ui.wheel=new Re({vertexColors:!0,roughness:.45,metalness:.6}),ui.chrome=new Re({color:14540253,roughness:.12,metalness:1}),ui.vc=new Re({vertexColors:!0,roughness:.55,metalness:.15})),ui}function xo(s,t=1){return new Re({color:1118481,emissive:new vt(s),emissiveIntensity:t,roughness:.3})}var bu={default:{nose:.36,hood:.52,cowl:.6,deck:.7,tail:.6,ws:.3,roofA:.42,roofB:.58,rear:.76,roofH:1,cabW:.72,waist:.93,haunch:1,nTop:2.6},bugatti:{nose:.42,hood:.56,cowl:.62,deck:.72,tail:.66,ws:.32,roofA:.44,roofB:.57,rear:.74,cabW:.7,waist:.9,haunch:1,nTop:2.4},veyron:{nose:.45,hood:.58,cowl:.64,deck:.73,tail:.68,ws:.31,roofA:.43,roofB:.56,rear:.72,cabW:.72,waist:.95,haunch:.99,nTop:2.2},koenigsegg:{nose:.34,hood:.5,cowl:.6,deck:.66,tail:.52,ws:.28,roofA:.4,roofB:.56,rear:.78,cabW:.68,waist:.92,haunch:1},rimac:{nose:.36,hood:.5,cowl:.6,deck:.66,tail:.6,ws:.3,roofA:.43,roofB:.58,rear:.8,cabW:.72,waist:.95,haunch:1},wedge:{nose:.3,hood:.48,cowl:.58,deck:.7,tail:.66,ws:.31,roofA:.42,roofB:.55,rear:.74,cabW:.7,waist:.9,haunch:1,nTop:3.2},longtail:{nose:.32,hood:.45,cowl:.56,deck:.62,tail:.5,ws:.28,roofA:.4,roofB:.54,rear:.82,cabW:.66,waist:.9,haunch:.98},lmp:{nose:.3,hood:.36,cowl:.4,deck:.62,tail:.6,ws:.27,roofA:.38,roofB:.52,rear:.78,roofH:1,cabW:.52,waist:.82,haunch:1,nTop:2.2},amg:{nose:.38,hood:.5,cowl:.58,deck:.7,tail:.66,ws:.3,roofA:.42,roofB:.58,rear:.76,cabW:.66,waist:.88,haunch:1},mclaren:{nose:.36,hood:.52,cowl:.6,deck:.68,tail:.62,ws:.3,roofA:.42,roofB:.58,rear:.77,cabW:.68,waist:.9,haunch:1},ferrari:{nose:.32,hood:.48,cowl:.58,deck:.7,tail:.64,ws:.31,roofA:.44,roofB:.58,rear:.76,cabW:.7,waist:.9,haunch:1,nTop:2.3},porsche:{nose:.38,hood:.52,cowl:.6,deck:.72,tail:.66,ws:.32,roofA:.45,roofB:.56,rear:.74,roofH:.94,cabW:.7,waist:.92,haunch:1},pagani:{nose:.36,hood:.5,cowl:.6,deck:.7,tail:.64,ws:.31,roofA:.43,roofB:.58,rear:.76,cabW:.66,waist:.88,haunch:1,nTop:2.2},lambo:{nose:.3,hood:.46,cowl:.56,deck:.7,tail:.68,ws:.28,roofA:.4,roofB:.56,rear:.8,cabW:.7,waist:.94,haunch:1,nTop:3.6}};function Eu(s,t){if(s.truck)return Mg(s,t);let e=Tu(t),n={...bu.default,...bu[s.look.style]||{}},{L:i,W:r,H:a}=s.dims,o=s.wheelbase,l=o*(1-s.wf),c=o*s.wf,u=(i-o)*.44,f=(i-o)*.56,d=-(l+u),h=c+f,g=It=>d+(h-d)*It,y=It=>(It-d)/(h-d),p=s.tire.r,m=.1,x=r/2,M=new Ee;M.name=s.name;let v=new In({color:new vt(s.look.color),metalness:.55,roughness:.28,clearcoat:1,clearcoatRoughness:.08,envMapIntensity:1.2}),T=new In({color:new vt(s.look.accent),metalness:.4,roughness:.35,clearcoat:.6}),w=y(-l),_=y(c),S=$n([[0,a*n.nose],[.07,a*(n.nose+.08)],[w,a*n.hood],[n.ws,a*n.cowl],[n.rear,a*n.deck],[.93,a*n.deck*.98],[1,a*n.tail]]),C=$n([[0,m+.08],[.08,m],[.92,m],[1,m+.12]]),R=$n([[0,x*.78],[.08,x*.95],[w,x*.99],[(w+_)/2,x*n.waist],[_,x*n.haunch],[.95,x*.96],[1,x*.86]]),I=ms({z0:d,z1:h,top:S,bottom:C,width:R,nTop:n.nTop,nBot:5}),D=new Ft(I,v);D.castShadow=!0,D.receiveShadow=!0,M.add(D);let B=a*n.roofH,P=$n([[n.ws,a*n.cowl-.02],[n.roofA,B],[n.roofB,B*.99],[n.rear,a*n.deck+.01]]),k=It=>S(It)-.12,q=$n([[n.ws,x*n.cabW*.98],[n.roofA,x*n.cabW*.82],[n.roofB,x*n.cabW*.8],[n.rear,x*n.cabW*.7]]),O=ms({z0:g(n.ws),z1:g(n.rear),n:24,m:18,top:It=>P(n.ws+(n.rear-n.ws)*It),bottom:It=>k(n.ws+(n.rear-n.ws)*It),width:It=>q(n.ws+(n.rear-n.ws)*It),nTop:2.2,nBot:6}),j=new Ft(O,e.glass);j.castShadow=!0,M.add(j);let H=n.roofA-.02,$=n.roofB+.03,tt=ms({z0:g(H),z1:g($),n:10,m:14,top:It=>P(H+($-H)*It)+.012,bottom:It=>P(H+($-H)*It)-.05,width:It=>q(H+($-H)*It)*.78,nTop:2.2,nBot:2.2}),mt=new Ft(tt,v);mt.castShadow=!0,M.add(mt);let wt=Ie([Dt(r*.96,.06,.5,0,m+.02,d+.3,"#111"),Dt(r*.9,.12,.45,0,m+.1,h-.25,"#111"),Dt(.06,.1,o*.75,x*.97,m+.06,(c-l)/2,"#111"),Dt(.06,.1,o*.75,-x*.97,m+.06,(c-l)/2,"#111"),Dt(r*.5,.12,.08,0,a*.26,d+.04,"#0a0a0a")]);M.add(new Ft(wt,e.vc));for(let[It,Qt]of[[-l,1],[-l,-1],[c,1],[c,-1]]){let ie=new Ft(new Ue(p*1.12,p*1.12,.36,18,1,!1,0,Math.PI),e.dark);ie.rotation.z=Math.PI/2,ie.rotation.x=0,ie.position.set(Qt*(x-.2),p,It),M.add(ie)}let Q=xo("#ffffff",2.5),ct=xo("#ff1010",1.2),yt=new Ft(Ie([Dt(.42,.06,.14,x*.62,S(.06)-.08,d+.22,"#fff"),Dt(.42,.06,.14,-x*.62,S(.06)-.08,d+.22,"#fff")]),Q);M.add(yt);let At=new Ft(Ie([Dt(r*.86,.05,.06,0,S(.985)-.06,h-.02,"#f00")]),ct);M.add(At);let lt=[];if(s.look.style==="bugatti"||s.look.style==="veyron"){let It=new Ft(new Ti(.2,.035,8,20,Math.PI*1.6),e.chrome);It.rotation.z=Math.PI*.7,It.position.set(0,a*.27,d+.05),M.add(It);for(let Qt of[1,-1]){let ie=new Ft(new Ti(.55,.03,6,24,Math.PI*1.15),new In({color:s.look.accent,metalness:.9,roughness:.2}));ie.rotation.y=Math.PI/2,ie.rotation.z=Math.PI*.42,ie.position.set(Qt*x*n.waist*1,a*.5,-l+o*.42),M.add(ie)}}if(s.look.style==="amg"&&(lt.push(Dt(.28,.32,1.6,0,a*1+.1,g(.5),s.look.color)),lt.push(Dt(.03,.35,1.2,0,a*.82,g(.82),s.look.color))),s.look.style==="porsche")for(let It of[1,-1])lt.push(Dt(.1,.06,.1,It*.22,a*n.deck+.03,g(.7),"#333"));(s.look.wing==="fins"||s.look.style==="lmp")&&(lt.push(Dt(.03,.32,1.3,x*.6,a*n.deck+.12,g(.86),s.look.color)),lt.push(Dt(.03,.32,1.3,-x*.6,a*n.deck+.12,g(.86),s.look.color))),lt.length&&M.add(new Ft(Ie(lt),new In({vertexColors:!0,metalness:.5,roughness:.3,clearcoat:1})));let Rt=null,te=s.look.wing;if(te){Rt=new Ee;let It=te==="longtail"||te==="lmp"||te==="f1",Qt=r*(It?.92:.78),ie=It?.42:.3,qt=new Ft(new Me(Qt,.035,ie),te==="active"?v:T);if(qt.castShadow=!0,qt.rotation.x=-.08,Rt.add(qt),It){for(let Se of[1,-1]){let ue=new Ft(new Me(.03,.42,.2),T);ue.position.set(Se*Qt*.28,-.2,.05),Rt.add(ue);let Be=new Ft(new Me(.02,.22,ie*1.2),T);Be.position.set(Se*Qt/2,-.06,0),Rt.add(Be)}Rt.position.set(0,a*n.deck+.4,h-.35)}else Rt.position.set(0,S(.95)+.02,h-.22);Rt.userData.active=te==="active"||te==="small"||te==="flaps",Rt.userData.baseY=Rt.position.y,M.add(Rt)}let Ct=new Ft(new Ue(.06,.06,.15,12),e.chrome);Ct.rotation.x=Math.PI/2,Ct.position.set(0,a*.3,h-.02),M.add(Ct);let $t=wu(p,.32,s.look.rim||"#c0c3c8",s.look.style==="bugatti"?10:5),Jt=[];for(let[It,Qt,ie]of[[-l,1,!0],[-l,-1,!0],[c,1,!1],[c,-1,!1]]){let qt=new Ee;qt.position.set(Qt*(x-.19),p,It);let Se=new Ft($t.wheel,e.wheel);Se.castShadow=!0,Qt<0&&(Se.scale.x=-1),qt.add(Se);let ue=new Ft($t.caliper,e.vc);Qt<0&&(ue.scale.x=-1),qt.add(ue),M.add(qt),Jt.push({pivot:qt,spin:Se,front:ie,side:Qt})}let kt=Au(M,d,a*.32,x);return{group:M,wheels:Jt,wing:Rt,headMat:Q,tailMat:ct,bodyMat:v,lights:kt,len:i,zF:d,zR:h,trailers:[]}}function Au(s,t,e,n){let i=new Ys(16774368,0,140,.48,.45,1.4);return i.position.set(0,e,t+.2),i.target.position.set(0,0,t-30),i.castShadow=!1,s.add(i),s.add(i.target),{spot:i}}function Mg(s,t){let e=Tu(t),n=new Ee,{W:i,H:r}=s.dims,a=s.wheelbase,o=a*(1-s.wf),l=a*s.wf,c=s.tire.r,u=i/2,f=s.look.color,d=[],h=s.truck.cab==="us";if(h){d.push(Dt(i*.86,1.25,2.4,0,1.55,-o-.3,f)),d.push(Dt(i*.98,.7,.2,0,1,-o-1.55,"#d8d8d8")),d.push(Dt(i*.62,1.1,.1,0,1.7,-o-1.52,"#c0c0c0")),d.push(Dt(i,2,1.9,0,2.3,-o+1.95,f)),d.push(Dt(i,2.4,1.6,0,2.5,-o+3.6,f)),d.push(Dt(i*1.02,.25,1.3,0,.95,-o+.4,"#e3e3e3")),d.push(Dt(i*1.08,1,.12,0,1.25,-o-1.75,"#d0d0d0"));for(let S of[1,-1])d.push(Dt(.5,.5,1.4,S*u*.9,1,-o+1.4,"#cfcfcf"))}else d.push(Dt(i,2.6,2.3,0,2.35,-o-.1,f)),d.push(Dt(i*.98,.5,.25,0,.9,-o-1.2,"#2a2a2a")),d.push(Dt(i*.7,.9,.06,0,1.6,-o-1.26,s.look.accent)),d.push(Dt(i*.9,.4,.2,0,3.9,-o+.2,f));d.push(Dt(i*.55,.3,a+2.6,0,.95,(l-o)/2+.5,"#1a1a1a"));let g=new Ft(Ie(d),new In({vertexColors:!0,metalness:.4,roughness:.35,clearcoat:.8}));g.castShadow=!0,g.receiveShadow=!0,n.add(g);let y=h?-o+1:-o-1.27,p=new Ft(new Me(i*.9,.95,.05),e.glass);p.position.set(0,h?2.75:2.9,y),p.rotation.x=h?-.25:-.05,n.add(p);for(let S of[1,-1]){let C=new Ft(new Me(.05,.8,1),e.glass);C.position.set(S*u*1,h?2.75:2.9,h?-o+1.6:-o-.6),n.add(C)}if(h)for(let S of[1,-1]){let C=new Ft(new Ue(.09,.09,2.6,10),e.chrome);C.position.set(S*u*.95,3.3,-o+2.8),n.add(C)}let m=xo("#ffffff",2.5),x=xo("#ff1010",1.2);n.add(new Ft(Ie([Dt(.35,.18,.08,u*.75,1.1,h?-o-1.62:-o-1.25,"#fff"),Dt(.35,.18,.08,-u*.75,1.1,h?-o-1.62:-o-1.25,"#fff")]),m));let M=wu(c,.3,"#d9d9d9",10),v=[],T=[[-o,!0],[l-.65,!1],[l+.65,!1]];for(let[S,C]of T)for(let R of[1,-1]){let I=new Ee;I.position.set(R*(u-.22),c,S);let D=new Ft(M.wheel,e.wheel);D.castShadow=!0,R<0&&(D.scale.x=-1),I.add(D),n.add(I),v.push({pivot:I,spin:D,front:C,side:R})}let w=[];for(let S of s.truck.trailers){let C=new Ee,R=[],I=S.len,D=-S.axleBack-.4,B=I-S.axleBack-.4;S.kind==="curtain"?(R.push(Dt(i,2.8,I,0,2.6,(D+B)/2,S.color)),R.push(Dt(i*1.01,.25,I,0,1.15,(D+B)/2,"#333"))):(R.push(Dt(i,1.6,I-.4,0,2,(D+B)/2,S.color)),R.push(Dt(i*.96,.1,I-.6,0,2.82,(D+B)/2,"#6b5a46")),R.push(Dt(i*.5,.3,I,0,1.05,(D+B)/2,"#222"))),S.dolly&&R.push(Dt(.15,.15,S.dolly+1.5,0,.9,D-S.dolly/2,"#333"));let P=new Ft(Ie(R),e.vc);P.castShadow=!0,P.receiveShadow=!0,C.add(P);let k=[],q=S.dolly?[D-S.dolly+.2,D-S.dolly+1.5,-.65,.65]:[-1.3,0,1.3];for(let j of q)for(let H of[1,-1]){let $=new Ee;$.position.set(H*(u-.22),c,j);let tt=new Ft(M.wheel,e.wheel);H<0&&(tt.scale.x=-1),$.add(tt),C.add($),k.push({pivot:$,spin:tt,front:!1,side:H})}let O=new Ft(Ie([Dt(.3,.12,.05,u*.8,1.2,B+.02,"#f00"),Dt(.3,.12,.05,-u*.8,1.2,B+.02,"#f00")]),x);C.add(O),w.push({group:C,wheels:k})}let _=Au(n,h?-o-1.6:-o-1.25,1.2,u);return{group:n,wheels:v,wing:null,headMat:m,tailMat:x,bodyMat:null,lights:_,len:s.dims.L,zF:h?-o-1.8:-o-1.3,zR:l+1.5,trailers:w}}function Ru(){let s=[],t=(i,r,a,o,l)=>{let c=[],u=a/2,f=-r/2,d=r/2,h={nose:.5,hood:.62,cowl:.66,ws:.3,roofA:.42,roofB:.72,rear:.9,deck:.66,tail:.62,...l},g=$n([[0,o*h.nose],[.08,o*h.hood],[h.ws,o*h.cowl],[h.rear,o*h.deck],[1,o*h.tail]]),y=$n([[0,.25],[.1,.18],[.9,.18],[1,.25]]),p=$n([[0,u*.85],[.1,u],[.9,u],[1,u*.9]]);c.push(ms({z0:f,z1:d,n:16,m:12,top:g,bottom:y,width:p,nTop:3,nBot:5,color:[1,1,1]}));let m=$n([[h.ws,o*h.cowl],[h.roofA,o],[h.roofB,o],[h.rear,o*h.deck]]),x=[.06,.08,.1];c.push(ms({z0:f+r*h.ws,z1:f+r*h.rear,n:10,m:10,top:w=>m(h.ws+(h.rear-h.ws)*w),bottom:w=>g(h.ws+(h.rear-h.ws)*w)-.1,width:w=>u*(.9-.08*w),nTop:3,nBot:6,color:x})),c.push(ms({z0:f+r*(h.roofA-.03),z1:f+r*(h.roofB+.03),n:6,m:10,top:()=>o+.015,bottom:()=>o-.05,width:()=>u*.82,nTop:3,nBot:3,color:[1,1,1]}));let M=l.wr||.33;for(let w of[f+r*.18,d-r*.18])for(let _ of[1,-1]){let S=new Ue(M,M,.24,12);S.rotateZ(Math.PI/2),S.translate(_*(u-.1),M,w),c.push(un(S,"#151515"))}let v=Ie(c),T=Ie([Dt(.3,.1,.05,u*.65,g(.05)-.12,f+.05,"#fff6e0"),Dt(.3,.1,.05,-u*.65,g(.05)-.12,f+.05,"#fff6e0"),Dt(.32,.1,.05,u*.7,g(.97)-.12,d-.02,"#ff1a10"),Dt(.32,.1,.05,-u*.7,g(.97)-.12,d-.02,"#ff1a10")]);s.push({name:i,L:r,W:a,H:o,geo:v,lights:T,headY:g(.05)-.12,tailY:g(.97)-.12})};t("limousine",4.8,1.84,1.45,{}),t("kompakt",4.25,1.79,1.47,{ws:.28,roofB:.8,rear:.97,deck:.9,tail:.85,hood:.6}),t("kombi",4.9,1.85,1.5,{roofB:.88,rear:.97,deck:.92,tail:.88}),t("suv",4.75,1.93,1.72,{nose:.55,hood:.66,cowl:.7,roofB:.86,rear:.97,deck:.92,tail:.86,wr:.38}),t("transporter",5.9,2,2.5,{nose:.45,hood:.5,cowl:.55,ws:.14,roofA:.24,roofB:.97,rear:.99,deck:.98,tail:.97,wr:.36}),((i,r)=>{let a=[];a.push(Dt(2.5,2.6,2.3,0,2.35,-7.1,"#ffffff")),a.push(Dt(2.3,.9,.08,0,1.25,-8.27,"#222")),a.push(un(new Me(2.3,.95,.05).translate(0,2.85,-8.27),"#0d1218")),a.push(Dt(2.55,2.8,13.6,0,2.65,.9,r)),a.push(Dt(1.2,.3,16,0,1,-.6,"#1a1a1a"));for(let l of[-7.4,-4.6,-3.4,4.6,5.9,7.2])for(let c of[1,-1]){let u=new Ue(.52,.52,.3,12);u.rotateZ(Math.PI/2),u.translate(c*1.05,.52,l),a.push(un(u,"#151515"))}let o=Ie([Dt(.3,.16,.05,.9,1.1,-8.3,"#fff6e0"),Dt(.3,.16,.05,-.9,1.1,-8.3,"#fff6e0"),Dt(.3,.14,.05,1,1.2,7.72,"#ff1a10"),Dt(.3,.14,.05,-1,1.2,7.72,"#ff1a10")]);s.push({name:i,L:16.5,W:2.55,H:4,geo:Ie(a),lights:o,truck:!0,cabTint:!0,headY:1.1,tailY:1.2})})("sattelzug","#e8e8e8");let n=[];n.push(Dt(2.55,2.9,12,0,1.75,0,"#ffffff")),n.push(un(new Me(2.57,1,11.2).translate(0,2.2,.2),"#101820"));for(let i of[-3.9,3.6])for(let r of[1,-1]){let a=new Ue(.5,.5,.3,12);a.rotateZ(Math.PI/2),a.translate(r*1.1,.5,i),n.push(un(a,"#151515"))}return s.push({name:"bus",L:12,W:2.55,H:3.2,geo:Ie(n),lights:Ie([Dt(.3,.16,.05,.9,.7,-6.02,"#fff6e0"),Dt(.3,.16,.05,-.9,.7,-6.02,"#fff6e0"),Dt(.3,.14,.05,1,.9,6.02,"#ff1a10"),Dt(.3,.14,.05,-1,.9,6.02,"#ff1a10")]),truck:!0,bus:!0,headY:.7,tailY:.9}),s}var Sg=[.12,.08,.06,.06,.1,.25,.6,1,.95,.75,.7,.72,.75,.72,.75,.85,1,1,.85,.65,.5,.4,.3,.2],bg=[.14,.1,.07,.06,.1,.24,.55,.92,.9,.75,.75,.8,.88,.95,1.05,1.12,1.12,1,.85,.68,.55,.45,.36,.26],wg=[.2,.14,.09,.06,.06,.1,.18,.3,.45,.6,.72,.8,.82,.8,.75,.72,.7,.65,.6,.5,.42,.38,.32,.25],Tg=[.22,.15,.1,.07,.05,.06,.1,.15,.22,.35,.48,.55,.58,.6,.62,.65,.65,.62,.58,.5,.42,.35,.28,.2],Eg=[.55,.5,.5,.55,.65,.8,.95,1,1,1,1,1,1,1,1,1,.95,.85,.75,.7,.65,.6,.6,.58],Ag={motorway:11,trunk:8,primary:6,secondary:4,tertiary:3,minor:2.2,service:.4},Cu={motorway:.24,trunk:.13,primary:.08,secondary:.05,tertiary:.03,minor:.01,service:.01},Pu=["#f2f2f2","#e8e8e8","#1a1a1a","#222428","#9ea3a8","#7d8288","#5b5f64","#2b3f66","#1d2e4f","#8a1c1c","#b31f24","#2f4f3a","#6b4e2e","#c7b48a","#3a6ea5","#e0c341"],Iu=["#f4f4f4","#e6e6e6","#d0d4d8","#1f3f7a","#a01818","#2a2a2a","#ffffff","#f0e6c8"];function Fi(s,t,e,n,i){let r=Math.floor((s%24+24)%24),a=s-Math.floor(s),o=c=>c[r]*(1-a)+c[(r+1)%24]*a;if(!e)return o(t===6?Tg:t===5?wg:t===4?bg:Sg);let l=n>-10&&n<30&&i>35&&i<60;return t===6?l?s>=22?.55:.04:.4:t===5?s<14?.5:.25:o(Eg)}var _o=class{constructor(t,e){this.scene=t,this.world=e,this.types=Ru(),this.vehicles=[],this.enabled=!0,this.density=1,this.maxVehicles=140,this.radius=900,this.spawnTimer=0,this.lht=!1,this.cap=220,this.group=new Ee,t.add(this.group);let n=new Re({vertexColors:!0,roughness:.4,metalness:.35}),i=new Cn({vertexColors:!0,toneMapped:!1});this.meshes=this.types.map(o=>{let l=new qn(o.geo,n,this.cap);l.instanceMatrix.setUsage(so),l.setColorAt(0,new vt(1,1,1)),l.count=0,l.castShadow=!0,l.receiveShadow=!0,l.frustumCulled=!1;let c=new qn(o.lights,i,this.cap);return c.instanceMatrix.setUsage(so),c.count=0,c.frustumCulled=!1,this.group.add(l),this.group.add(c),{body:l,lights:c,free:Array.from({length:this.cap},(u,f)=>this.cap-1-f),used:0}});let r=po(),a=(o,l)=>{let c=new xe;c.setAttribute("position",new re(new Float32Array(this.cap*2*3),3)),c.setDrawRange(0,0);let u=new Pn({size:l,map:r,color:o,transparent:!0,depthWrite:!1,blending:Ci,opacity:0,toneMapped:!1}),f=new Xn(c,u);return f.frustumCulled=!1,this.group.add(f),f};this.headPts=a(new vt(1,.95,.85),2.6),this.tailPts=a(new vt(1,.12,.08),1.6),this._m4=new ne,this._q=new je,this._e=new Mn(0,0,0,"YXZ"),this._p=new U,this._s=new U(1,1,1),this._smp={},this.hash=new Map,e.on("tileRemoved",o=>{for(let l of this.vehicles)l.e&&l.e.tile===o&&(l.dead=!0)})}clear(){for(let t of this.vehicles)this._release(t);this.vehicles.length=0}_release(t){this.meshes[t.ti].free.push(t.slot)}_laneOff(t){return hr(t.e,Math.min(t.lane,t.e.lanes-1))*(this.lhtOf(t.e)?-1:1)}lhtOf(t){return t.tile&&t.tile.lht}_pos(t){let e=t.e,n=t.dir>0?t.s:e.len-t.s,i=e.sample(n,this._smp),r=i.tx*t.dir,a=i.tz*t.dir,o=-a,l=r;t.x=i.x+o*t.lat,t.z=i.z+l*t.lat,t.y=i.y,t.hx=r,t.hz=a,t.slope=i.slope*t.dir}_chooseNext(t){let e=this.world.graph.exits(t.e,t.dir>0);if(!e.length){t.next=null;return}let n=t.e,i=t.dir>0?n.n-1:0,r=t.dir>0?n.n-2:1,a=n.pts[i*3]-n.pts[r*3],o=n.pts[i*3+2]-n.pts[r*3+2],l=Math.hypot(a,o)||1;a/=l,o/=l;let c=0,u=e.map(h=>{let g=h.e,y=h.dir>0?0:g.n-1,p=h.dir>0?1:g.n-2,m=g.pts[p*3]-g.pts[y*3],x=g.pts[p*3+2]-g.pts[y*3+2],M=Math.hypot(m,x)||1;m/=M,x/=M;let v=a*m+o*x,T=(g.traffic+.04)*Math.pow(.15+.85*Math.max(0,v),2);return v<-.3&&(T*=.02),n.cls==="motorway"&&!n.ramp&&g.ramp&&(T*=.12),g.traffic===0&&(T*=.05),h.cos=v,c+=T,T}),f=Math.random()*c,d=0;for(;d<e.length-1&&(f-=u[d],!(f<=0));d++);t.next=e[d]}_turnSpeed(t){if(!t.next)return 4;let e=t.next.cos!==void 0?t.next.cos:1;if(e>.97)return 99;let n=Math.acos(Math.max(-1,Math.min(1,e))),i=Math.max(5,14/n);return Math.sqrt(3*i)}_desired(t,e,n){let i=t.speed/3.6;return t.tile&&t.tile.urban>.55&&t.cls!=="motorway"&&t.cls!=="trunk"&&(i=Math.min(i,50/3.6)),t.cls==="motorway"&&!t.ramp&&t.speed>=130&&(i=e?85/3.6:(115+Math.random()*60)/3.6),e&&(i=Math.min(i,n?80/3.6:85/3.6)),i*(.9+Math.random()*.2)}_spawn(t,e,n,i){let r=i.lon,a=i.lat,o=(Cu[t.cls]||.02)*Fi(i.hour,i.weekday,!0,r,a)/Math.max(.15,Fi(i.hour,i.weekday,!1,r,a)),l=Math.random()<Math.min(.5,o),c=t.tile&&t.tile.urban>.6,u=!l&&c&&(t.cls==="primary"||t.cls==="secondary")&&Math.random()<.05,f;if(l)f=this.types.findIndex(M=>M.name==="sattelzug");else if(u)f=this.types.findIndex(M=>M.name==="bus");else{let M=Math.random();f=M<.32?0:M<.6?1:M<.75?2:M<.93?3:4}let d=this.meshes[f];if(!d.free.length)return null;let h=t.oneway===-1?-1:t.oneway===1||Math.random()<.5?1:-1,g=t.lanes,y=Math.floor(Math.random()*g);(l||u)&&(y=Math.min(y,g>=3?1:0));let p=this.types[f],m={ti:f,type:p,e:t,dir:h,s:e,lane:y,lat:0,v:0,a:0,len:p.L,w:p.W,truck:!!p.truck,bus:!!p.bus,next:null,crashed:0,timer:Math.random(),dead:!1,x:0,y:0,z:0,hx:0,hz:1};m.lat=this._laneOff(m),m.v0=this._desired(t,m.truck,m.bus),m.v=m.v0*.85,m.slot=d.free.pop();let x=new vt(m.truck?Iu[Math.floor(Math.random()*Iu.length)]:Pu[Math.floor(Math.random()*Pu.length)]);m.color=x,this._pos(m);for(let M of this.vehicles)if(Math.abs(M.x-m.x)<30&&Math.abs(M.z-m.z)<30&&Math.hypot(M.x-m.x,M.z-m.z)<(m.len+M.len)/2+12)return d.free.push(m.slot),null;return n&&Math.hypot(n.x-m.x,n.z-m.z)<25?(d.free.push(m.slot),null):(this._chooseNext(m),this.vehicles.push(m),m)}_candidates(t,e,n){let i=this.radius,r=[],a=0,o=0,l=Fi(n.hour,n.weekday,!1,n.lon,n.lat),c=Fi(n.hour,n.weekday,!0,n.lon,n.lat);for(let u of this.world.tiles.values()){if(u.state!=="ready"||!u.edges||t<u.ox-i||t>u.ox+u.size+i||e<u.oz-i||e>u.oz+u.size+i)continue;let f=.35+.9*u.urban;for(let d of u.edges){if(!d.traffic)continue;let h=d.pts[Math.floor(d.n/2)*3],g=d.pts[Math.floor(d.n/2)*3+2],y=Math.hypot(h-t,g-e);if(y>i)continue;let p=Ag[d.cls]||1,m=Cu[d.cls]||.02,x=l*(1-m)+c*m,M=d.oneway?d.lanes:d.lanes*2,v=d.len/1e3*p*M*x;d.cls!=="motorway"&&d.cls!=="trunk"&&(v*=f),a+=v,o+=v,r.push({e:d,w:v,d:y})}}return{list:r,target:Math.min(this.maxVehicles,a*this.density),total:o}}update(t,e,n,i,r){let a=this.world;if(!this.enabled){this.vehicles.length&&this.clear();for(let h of this.meshes)h.body.count=0,h.lights.count=0;this.headPts.geometry.setDrawRange(0,0),this.tailPts.geometry.setDrawRange(0,0);return}let o=e.x,l=e.z;if(this.spawnTimer-=t,this.spawnTimer<=0){this.spawnTimer=.25;let h=this._candidates(o,l,n);this.target=h.target;let g=0,y=this.vehicles.length<h.target*.5;for(;this.vehicles.length<h.target&&g++<(y?40:6)&&h.list.length;){let p=Math.random()*h.total,m=h.list[0];for(let C of h.list)if(p-=C.w,p<=0){m=C;break}let x=m.e,M=Math.random()*x.len,v={};x.sample(M,v);let T=v.x-o,w=v.z-l,_=Math.hypot(T,w),S=T*e.hx+w*e.hz<0;!y&&_<260&&!(S&&_>90)||y&&_<60||this._spawn(x,x.oneway===-1?x.len-M:M,e,n)}}let c=this.hash;c.clear();let u=40,f=h=>{let g=Math.floor(h.x/u)*100003+Math.floor(h.z/u),y=c.get(g);y||c.set(g,y=[]),y.push(h)};for(let h of this.vehicles)f(h);let d={x:o,z:l,hx:e.hx,hz:e.hz,v:e.speed,len:e.len,w:e.w,isPlayer:!0};f(d);for(let h of this.vehicles){if(h.dead)continue;if(Math.hypot(h.x-o,h.z-l)>this.radius+280){h.dead=!0;continue}if(h.crashed>0)h.crashed-=t,h.v=Math.max(0,h.v-7*t),h.crashed<=0&&Math.hypot(h.x-o,h.z-l)>120&&(h.dead=!0),h.s+=h.v*t;else{let m=200,x=0,M=h.x+h.hx*45,v=h.z+h.hz*45,T=Math.floor(M/u),w=Math.floor(v/u);for(let O=-1;O<=1;O++)for(let j=-1;j<=1;j++){let H=c.get((T+O)*100003+(w+j));if(H)for(let $ of H){if($===h)continue;let tt=$.x-h.x,mt=$.z-h.z,wt=tt*h.hx+mt*h.hz;if(wt<=0||wt>120)continue;let Q=-tt*h.hz+mt*h.hx;if(Math.abs(Q)>($.isPlayer?2.2:1.7))continue;let ct=$.hx*h.hx+$.hz*h.hz;if(!$.isPlayer&&ct<.3)continue;let yt=wt-(h.len+($.len||4.5))/2;yt<m&&(m=yt,x=$.isPlayer?Math.max(0,$.v*Math.max(0,ct)):$.v*ct)}}let _=h.dir>0?h.s:h.e.len-h.s,S=h.v0,C=Math.min(60,h.e.len-h.s);for(let O of[0,15,30,45,60]){if(O>C)break;let j=h.dir>0?_+O:_-O,H=h.e.vmaxAt(j);S=Math.min(S,Math.sqrt(H*H+2*2.5*O))}let R=h.e.len-h.s;if(R<80){let O=this._turnSpeed(h);S=Math.min(S,Math.sqrt(O*O+2*2.2*R))}let I=h.truck?.8:1.7,D=2.6,B=2.5,P=h.truck?1.8:1.25,k=Math.max(1,S),q=I*(1-Math.pow(h.v/k,4));if(m<199){let O=B+Math.max(0,h.v*P+h.v*(h.v-x)/(2*Math.sqrt(I*D)));q-=I*Math.pow(O/Math.max(.5,m),2)}if(q-=(h.slope||0)*9.81*(h.truck?.6:.2),q=Math.max(-9,Math.min(I,q)),h.a=q,h.v=Math.max(0,h.v+q*t),h.s+=h.v*t,h.timer-=t,h.timer<=0&&h.e.lanes>1){h.timer=1+Math.random();let O=h.truck?Math.min(1,h.e.lanes-1):h.e.lanes-1,j=m<70&&x<h.v0-3&&h.lane<O,H=h.lane>0&&!j,$=j?h.lane+1:H?h.lane-1:-1;$>=0&&this._laneFree(h,$,c,u,H?80:40)&&(h.lane=$)}}let g=0;for(;h.s>=h.e.len&&g++<5;){if(!h.next||h.next.e.dead){h.dead=!0;break}h.s-=h.e.len,h.e=h.next.e,h.dir=h.next.dir,h.lane=Math.min(h.lane,h.e.lanes-1),h.truck&&(h.lane=Math.min(h.lane,h.e.lanes>=3?1:0)),h.v0=this._desired(h.e,h.truck,h.bus),this._chooseNext(h)}if(h.dead)continue;let p=this._laneOff(h)-h.lat;h.lat+=Math.sign(p)*Math.min(Math.abs(p),t*(Math.abs(p)>4?6:1.3)),this._pos(h)}this.collisions=[];for(let h of this.vehicles){if(h.dead)continue;let g=h.x-o,y=h.z-l;if(Math.abs(g)>25||Math.abs(y)>25)continue;let p=this._collide(h,e);p&&this.collisions.push(p)}if(this.vehicles.some(h=>h.dead)){let h=[];for(let g of this.vehicles)g.dead?this._release(g):h.push(g);this.vehicles=h}this._render(i,r)}_laneFree(t,e,n,i,r){let o=hr(t.e,e)*(this.lhtOf(t.e)?-1:1)-t.lat,l=Math.floor(t.x/i),c=Math.floor(t.z/i);for(let u=-2;u<=2;u++)for(let f=-2;f<=2;f++){let d=n.get((l+u)*100003+(c+f));if(d)for(let h of d){if(h===t)continue;let g=h.x-t.x,y=h.z-t.z,p=g*t.hx+y*t.hz,x=-(-g*t.hz+y*t.hx);if(Math.abs(x-o)>2.2)continue;let M=h.isPlayer?35:22;if(p>-M&&p<r)return!1}}return!0}_collide(t,e){let n=t.w*.5,i=e.w*.5,r=[-t.len/2+n,0,t.len/2-n],a=[-e.len/2+i,0,e.len/2-i],o=null;for(let l of r){let c=t.x+t.hx*l,u=t.z+t.hz*l;for(let f of a){let d=e.x+e.hx*f,h=e.z+e.hz*f,g=d-c,y=h-u,p=Math.hypot(g,y),m=n+i-p;m>0&&(!o||m>o.pen)&&(o={pen:m,nx:p>1e-4?g/p:1,nz:p>1e-4?y/p:0,v:t})}}return o&&Math.abs((t.y||0)-(e.y||0))>3?null:o}_render(t,e){for(let d of this.meshes)d.used=0;let n=this._m4,i=this._q,r=this._e,a=this._p,o=this._s,l=this.headPts.geometry.attributes.position.array,c=this.tailPts.geometry.attributes.position.array,u=0,f=e>.05;for(let d of this.vehicles){let h=this.meshes[d.ti];if(r.set(Math.atan(d.slope||0),Math.atan2(-d.hx,-d.hz),0,"YXZ"),i.setFromEuler(r),a.set(d.x-t.x,d.y,d.z-t.z),n.compose(a,i,o),h.body.setMatrixAt(h.used,n),h.lights.setMatrixAt(h.used,n),h.body.setColorAt(h.used,d.color),h.used++,f&&u<this.cap){let g=d.type,y=g.W*.32,p=-d.hz,m=d.hx,x=d.x+d.hx*g.L/2,M=d.z+d.hz*g.L/2,v=d.x-d.hx*g.L/2,T=d.z-d.hz*g.L/2;l[u*6]=x+p*y-t.x,l[u*6+1]=d.y+g.headY,l[u*6+2]=M+m*y-t.z,l[u*6+3]=x-p*y-t.x,l[u*6+4]=d.y+g.headY,l[u*6+5]=M-m*y-t.z,c[u*6]=v+p*y-t.x,c[u*6+1]=d.y+g.tailY,c[u*6+2]=T+m*y-t.z,c[u*6+3]=v-p*y-t.x,c[u*6+4]=d.y+g.tailY,c[u*6+5]=T-m*y-t.z,u++}}for(let d of this.meshes)d.body.count=d.used,d.lights.count=d.used,d.body.instanceMatrix.needsUpdate=!0,d.lights.instanceMatrix.needsUpdate=!0,d.body.instanceColor&&(d.body.instanceColor.needsUpdate=!0);this.headPts.geometry.setDrawRange(0,u*2),this.tailPts.geometry.setDrawRange(0,u*2),this.headPts.geometry.attributes.position.needsUpdate=!0,this.tailPts.geometry.attributes.position.needsUpdate=!0,this.headPts.material.opacity=Math.min(1,e*1.3),this.tailPts.material.opacity=Math.min(1,e*1.3)}};var Lu=s=>s/3.6;function Rg(s,t,e,n,i,r=3.5,a=.86){let o=n*2*Math.PI/60,l=o*i/Lu(t),c=o*i/Lu(e),u=[];for(let f=0;f<s;f++){let d=s===1?0:Math.pow(f/(s-1),a);u.push(+(l*Math.pow(c/l,d)/r).toFixed(3))}return{ratios:u,final:r}}function Cg(s){let{idle:t,redline:e,peakTorque:n,torqueFrom:i,torqueTo:r,powerKW:a,powerRpm:o}=s,l=[],c=a*6e4/(2*Math.PI*o),u=s.lowFrac!==void 0?s.lowFrac:s.aspiration==="NA"?.6:.42,f=40;for(let d=0;d<=f;d++){let h=t*.6+(e*1.04-t*.6)*d/f,g;if(h<i){let p=Math.max(0,(h-t*.6)/(i-t*.6));g=n*(u+(1-u)*(1-Math.pow(1-p,2.2)))}else if(h<=r)g=n;else if(h<=o){let p=(h-r)/Math.max(1,o-r);g=n+(c-n)*p}else{let p=(h-o)/Math.max(1,e-o);g=c*(1-.12*p*p)}let y=a*1e3/(h*2*Math.PI/60);g=Math.min(g,y*1.0005,n),l.push([Math.round(h),Math.round(g)])}return l}var Ze=s=>s,Ui=[Ze({id:"chiron-ss",tf:.9,maker:"Bugatti",name:"Chiron Super Sport",year:2021,cat:"Hypercar",country:"FR",engine:{kind:"ice",layout:"W16",displacement:7993,cylinders:16,aspiration:"Quad-Turbo",turbos:4,maxBoost:1.9,idle:900,redline:7100,limiter:7200,powerKW:1177,powerRpm:7050,peakTorque:1600,torqueFrom:2250,torqueTo:7e3,spool:.55,naFrac:.38,inertia:.32,sound:{kind:"w16",base:1}},trans:{label:"7-Gang-Doppelkupplung (DSG)",gears:7,shift:.09,first:105,top:452},drive:"AWD",front:.35,mass:1995,wf:.43,wheelbase:2.711,track:1.72,cg:.42,dims:{L:4.794,W:2.038,H:1.212},tire:{r:.355,mu:1.28,desc:"285/30 R20 \xB7 355/25 R21"},aero:{cd:.33,A:2.07,clA:.55,bal:.42},vmax:440,vmaxNote:"abgeregelt",z100:"2,4 s",z200:"5,8 s",look:{style:"bugatti",color:"#0e2a5c",accent:"#0a0a0c",wing:"active"}}),Ze({id:"jesko-absolut",tf:1.17,maker:"Koenigsegg",name:"Jesko Absolut",year:2021,cat:"Hypercar",country:"SE",engine:{kind:"ice",layout:"V8 (flatplane)",displacement:5065,cylinders:8,aspiration:"Biturbo + Luftinjektion",turbos:2,maxBoost:2,idle:950,redline:8500,limiter:8500,powerKW:1176,powerRpm:7800,peakTorque:1500,torqueFrom:5100,torqueTo:6e3,spool:.22,naFrac:.4,inertia:.18,lowFrac:.5,sound:{kind:"v8flat",base:1},fuel:"E85 (1280 PS mit Super)"},trans:{label:"9-Gang Light Speed Transmission (7 Kupplungen)",gears:9,shift:.03,first:90,top:540},drive:"RWD",mass:1420,wf:.44,wheelbase:2.7,track:1.68,cg:.4,dims:{L:4.85,W:2.03,H:1.21},tire:{r:.364,mu:1.32,desc:"275/35 R20 \xB7 325/30 R21"},aero:{cd:.278,A:1.88,clA:.25,bal:.4},vmax:531,vmaxNote:"theoretisch berechnet",z100:"\u2248 2,5 s",z200:"\u2013",look:{style:"koenigsegg",color:"#e8e8e6",accent:"#16181c",wing:"longtail"}}),Ze({id:"nevera",tf:1.32,maker:"Rimac",name:"Nevera",year:2021,cat:"Elektro-Hypercar",country:"HR",engine:{kind:"ev",layout:"4 E-Motoren (PMSM)",displacement:0,cylinders:0,aspiration:"elektrisch",turbos:0,maxBoost:0,idle:0,redline:18e3,limiter:18200,powerKW:1408,powerRpm:5e3,peakTorque:2360,torqueFrom:0,torqueTo:4e3,inertia:.08,battery:"120 kWh",sound:{kind:"ev",base:1}},trans:{label:"Eingang-Untersetzung je Achse",gears:1,shift:0,first:420,top:420},drive:"AWD",front:.42,mass:2300,wf:.48,wheelbase:2.745,track:1.7,cg:.4,dims:{L:4.75,W:1.986,H:1.208},tire:{r:.372,mu:1.36,desc:"275/35 R20 \xB7 315/35 R21"},aero:{cd:.3,A:2,clA:.6,bal:.45},vmax:412,vmaxNote:"abgeregelt",z100:"1,85 s",z200:"4,3 s",look:{style:"rimac",color:"#5a6066",accent:"#111214",wing:"active"}}),Ze({id:"tourbillon",tf:1,maker:"Bugatti",name:"Tourbillon",year:2026,cat:"Hybrid-Hypercar",country:"FR",engine:{kind:"hybrid",layout:"V16 (Saugmotor) + 3 E-Motoren",displacement:8300,cylinders:16,aspiration:"Saugmotor",turbos:0,maxBoost:0,idle:1e3,redline:9e3,limiter:9100,powerKW:1324,powerRpm:8800,peakTorque:1800,torqueFrom:1500,torqueTo:5500,lowFrac:.85,inertia:.22,electric:"3 E-Motoren, 800 PS",battery:"25 kWh",sound:{kind:"v16",base:1}},trans:{label:"8-Gang-Doppelkupplung",gears:8,shift:.07,first:110,top:455},drive:"AWD",front:.38,mass:1995,wf:.44,wheelbase:2.75,track:1.72,cg:.41,dims:{L:4.67,W:2.05,H:1.19},tire:{r:.371,mu:1.32,desc:"285/35 R20 \xB7 345/30 R21"},aero:{cd:.34,A:2.05,clA:.7,bal:.43},vmax:445,vmaxNote:"mit Speed-Key",z100:"2,0 s",z200:"< 5,0 s",look:{style:"bugatti",color:"#2b3e2e",accent:"#c9c6bf",wing:"active"}}),Ze({id:"venom-f5",tf:1.13,maker:"Hennessey",name:"Venom F5",year:2021,cat:"Hypercar",country:"US",engine:{kind:"ice",layout:"V8 \u201EFury\u201C",displacement:6555,cylinders:8,aspiration:"Biturbo",turbos:2,maxBoost:1.75,idle:900,redline:8500,limiter:8500,powerKW:1373,powerRpm:8e3,peakTorque:1617,torqueFrom:5500,torqueTo:6500,spool:.45,naFrac:.35,inertia:.2,lowFrac:.45,sound:{kind:"v8cross",base:1}},trans:{label:"7-Gang automatisiertes Einkupplungsgetriebe",gears:7,shift:.12,first:115,top:515},drive:"RWD",mass:1360,wf:.42,wheelbase:2.72,track:1.66,cg:.42,dims:{L:4.72,W:1.96,H:1.13},tire:{r:.357,mu:1.25,desc:"265/35 R19 \xB7 345/30 R20"},aero:{cd:.39,A:1.9,clA:.45,bal:.4},vmax:500,vmaxNote:"Ziel (gemessen 437)",z100:"\u2248 2,6 s",z200:"\u2248 4,7 s",look:{style:"wedge",color:"#c8461f",accent:"#151515",wing:"small"}}),Ze({id:"tuatara",tf:1.2,maker:"SSC",name:"Tuatara",year:2020,cat:"Hypercar",country:"US",engine:{kind:"ice",layout:"V8 (flatplane)",displacement:5900,cylinders:8,aspiration:"Biturbo",turbos:2,maxBoost:1.8,idle:950,redline:8800,limiter:8800,powerKW:1305,powerRpm:8800,peakTorque:1735,torqueFrom:6700,torqueTo:6800,spool:.4,naFrac:.36,inertia:.19,lowFrac:.42,sound:{kind:"v8flat",base:1},fuel:"E85 (1350 PS mit Super)"},trans:{label:"7-Gang automatisiertes Getriebe (Automac)",gears:7,shift:.1,first:112,top:480},drive:"RWD",mass:1350,wf:.43,wheelbase:2.72,track:1.66,cg:.4,dims:{L:4.68,W:2.05,H:1.07},tire:{r:.357,mu:1.25,desc:"245/35 R20 \xB7 345/30 R20"},aero:{cd:.279,A:1.85,clA:.35,bal:.4},vmax:455,vmaxNote:"gemessen (Mittel beider Richtungen)",z100:"\u2248 2,5 s",z200:"\u2013",look:{style:"longtail",color:"#2c2f36",accent:"#b8862b",wing:"fins"}}),Ze({id:"valkyrie",tf:1.1,maker:"Aston Martin",name:"Valkyrie",year:2021,cat:"Hybrid-Hypercar",country:"GB",engine:{kind:"hybrid",layout:"V12 Cosworth (Saugmotor) + KERS",displacement:6499,cylinders:12,aspiration:"Saugmotor",turbos:0,maxBoost:0,idle:1300,redline:11100,limiter:11200,powerKW:853,powerRpm:10500,peakTorque:900,torqueFrom:6e3,torqueTo:7e3,lowFrac:.62,inertia:.12,electric:"Rimac-KERS, 160 PS",sound:{kind:"v12",base:1.18}},trans:{label:"7-Gang Einkupplungsgetriebe (Ricardo)",gears:7,shift:.08,first:95,top:360},drive:"RWD",mass:1355,wf:.43,wheelbase:2.75,track:1.64,cg:.36,dims:{L:4.506,W:2.07,H:1.07},tire:{r:.364,mu:1.42,desc:"265/35 R20 \xB7 325/30 R21"},aero:{cd:.36,A:1.75,clA:2.6,bal:.42},vmax:350,vmaxNote:"abgeregelt",z100:"\u2248 2,6 s",z200:"\u2013",look:{style:"lmp",color:"#1d5c44",accent:"#d7dbd9",wing:"lmp"}}),Ze({id:"amg-one",tf:.68,maker:"Mercedes-AMG",name:"ONE",year:2022,cat:"Hybrid-Hypercar",country:"DE",engine:{kind:"hybrid",layout:"V6 1,6 l (F1-Technik) + 4 E-Motoren",displacement:1600,cylinders:6,aspiration:"Turbo + MGU-H",turbos:1,maxBoost:3.5,idle:1200,redline:11e3,limiter:11e3,powerKW:782,powerRpm:9e3,peakTorque:800,torqueFrom:4500,torqueTo:8e3,spool:.12,naFrac:.65,inertia:.09,lowFrac:.5,electric:"MGU-K, MGU-H, 2 Frontmotoren",sound:{kind:"v6f1",base:1}},trans:{label:"7-Gang automatisiertes Getriebe (AMG SPEEDSHIFT)",gears:7,shift:.06,first:105,top:362},drive:"AWD",front:.25,mass:1695,wf:.42,wheelbase:2.72,track:1.68,cg:.39,dims:{L:4.756,W:2.01,H:1.261},tire:{r:.355,mu:1.36,desc:"285/35 R19 \xB7 335/30 R20"},aero:{cd:.38,A:1.95,clA:1.8,bal:.42},vmax:352,vmaxNote:"abgeregelt",z100:"2,9 s",z200:"7,0 s",look:{style:"amg",color:"#b9bcc0",accent:"#111",wing:"f1"}}),Ze({id:"p1",tf:1.08,maker:"McLaren",name:"P1",year:2013,cat:"Hybrid-Hypercar",country:"GB",engine:{kind:"hybrid",layout:"V8 3,8 l + E-Motor",displacement:3799,cylinders:8,aspiration:"Biturbo",turbos:2,maxBoost:1.4,idle:900,redline:8500,limiter:8500,powerKW:674,powerRpm:7300,peakTorque:900,torqueFrom:4e3,torqueTo:6e3,spool:.35,naFrac:.55,inertia:.16,lowFrac:.6,electric:"E-Motor 179 PS",sound:{kind:"v8flat",base:.95}},trans:{label:"7-Gang-Doppelkupplung (SSG)",gears:7,shift:.07,first:95,top:360},drive:"RWD",mass:1547,wf:.42,wheelbase:2.67,track:1.65,cg:.39,dims:{L:4.588,W:1.946,H:1.188},tire:{r:.348,mu:1.3,desc:"245/35 R19 \xB7 315/30 R20"},aero:{cd:.34,A:1.9,clA:1.85,bal:.4},vmax:350,vmaxNote:"abgeregelt",z100:"2,8 s",z200:"6,8 s",look:{style:"mclaren",color:"#f07d0c",accent:"#151515",wing:"active"}}),Ze({id:"laferrari",tf:1.04,maker:"Ferrari",name:"LaFerrari",year:2013,cat:"Hybrid-Hypercar",country:"IT",engine:{kind:"hybrid",layout:"V12 6,3 l (Saugmotor) + HY-KERS",displacement:6262,cylinders:12,aspiration:"Saugmotor",turbos:0,maxBoost:0,idle:1e3,redline:9250,limiter:9250,powerKW:708,powerRpm:9e3,peakTorque:900,torqueFrom:4e3,torqueTo:6750,lowFrac:.62,inertia:.16,electric:"HY-KERS 163 PS",sound:{kind:"v12",base:1}},trans:{label:"7-Gang-Doppelkupplung (Getrag)",gears:7,shift:.06,first:100,top:365},drive:"RWD",mass:1585,wf:.41,wheelbase:2.65,track:1.68,cg:.38,dims:{L:4.702,W:1.992,H:1.116},tire:{r:.357,mu:1.3,desc:"265/30 R19 \xB7 345/30 R20"},aero:{cd:.35,A:1.9,clA:1.2,bal:.41},vmax:350,vmaxNote:"\xFCber 350",z100:"< 3,0 s",z200:"< 7,0 s",look:{style:"ferrari",color:"#c1121f",accent:"#111",wing:"active"}}),Ze({id:"918",tf:.86,maker:"Porsche",name:"918 Spyder",year:2013,cat:"Hybrid-Hypercar",country:"DE",engine:{kind:"hybrid",layout:"V8 4,6 l (Saugmotor) + 2 E-Motoren",displacement:4593,cylinders:8,aspiration:"Saugmotor",turbos:0,maxBoost:0,idle:900,redline:9150,limiter:9150,powerKW:652,powerRpm:8700,peakTorque:1280,torqueFrom:1e3,torqueTo:4e3,lowFrac:.9,inertia:.15,electric:"2 E-Motoren, 286 PS",sound:{kind:"v8flat",base:1.08}},trans:{label:"7-Gang-PDK (Doppelkupplung)",gears:7,shift:.06,first:85,top:355},drive:"AWD",front:.3,mass:1674,wf:.43,wheelbase:2.73,track:1.65,cg:.39,dims:{L:4.643,W:1.94,H:1.167},tire:{r:.364,mu:1.28,desc:"265/35 R20 \xB7 325/30 R21"},aero:{cd:.33,A:1.85,clA:.9,bal:.43},vmax:345,vmaxNote:"",z100:"2,6 s",z200:"7,2 s",look:{style:"porsche",color:"#b8bcb8",accent:"#202020",wing:"small"}}),Ze({id:"huayra-bc",tf:1.15,maker:"Pagani",name:"Huayra BC",year:2016,cat:"Hypercar",country:"IT",engine:{kind:"ice",layout:"V12 6,0 l (AMG M158)",displacement:5980,cylinders:12,aspiration:"Biturbo",turbos:2,maxBoost:1.5,idle:850,redline:6800,limiter:6800,powerKW:588,powerRpm:6e3,peakTorque:1100,torqueFrom:2e3,torqueTo:5600,spool:.4,naFrac:.45,inertia:.25,sound:{kind:"v12turbo",base:1}},trans:{label:"7-Gang automatisiertes Einkupplungsgetriebe (Xtrac)",gears:7,shift:.1,first:100,top:360},drive:"RWD",mass:1300,wf:.44,wheelbase:2.795,track:1.7,cg:.4,dims:{L:4.605,W:2.036,H:1.169},tire:{r:.356,mu:1.3,desc:"265/30 R20 \xB7 355/25 R21"},aero:{cd:.33,A:1.9,clA:1.2,bal:.42},vmax:350,vmaxNote:"ca.",z100:"2,8 s",z200:"\u2248 7,0 s",look:{style:"pagani",color:"#d9dadb",accent:"#1a3f73",wing:"flaps"}}),Ze({id:"revuelto",tf:.86,maker:"Lamborghini",name:"Revuelto",year:2023,cat:"Hybrid-Hypercar",country:"IT",engine:{kind:"hybrid",layout:"V12 6,5 l (Saugmotor) + 3 E-Motoren",displacement:6498,cylinders:12,aspiration:"Saugmotor",turbos:0,maxBoost:0,idle:1e3,redline:9500,limiter:9500,powerKW:747,powerRpm:9250,peakTorque:1100,torqueFrom:2e3,torqueTo:6750,lowFrac:.75,inertia:.17,electric:"3 E-Motoren, 3 \xD7 150 PS",sound:{kind:"v12",base:.95}},trans:{label:"8-Gang-Doppelkupplung (quer eingebaut)",gears:8,shift:.06,first:95,top:360},drive:"AWD",front:.3,mass:1772,wf:.44,wheelbase:2.779,track:1.72,cg:.41,dims:{L:4.947,W:2.033,H:1.16},tire:{r:.371,mu:1.3,desc:"265/35 R20 \xB7 345/30 R21"},aero:{cd:.36,A:2,clA:1,bal:.43},vmax:350,vmaxNote:"\xFCber 350",z100:"2,5 s",z200:"7,0 s",look:{style:"lambo",color:"#9ccc1d",accent:"#111",wing:"active"}}),Ze({id:"veyron-ss",tf:1.08,maker:"Bugatti",name:"Veyron 16.4 Super Sport",year:2010,cat:"Hypercar",country:"FR",engine:{kind:"ice",layout:"W16",displacement:7993,cylinders:16,aspiration:"Quad-Turbo",turbos:4,maxBoost:1.6,idle:900,redline:6400,limiter:6600,powerKW:882,powerRpm:6400,peakTorque:1500,torqueFrom:3e3,torqueTo:5e3,spool:.6,naFrac:.38,inertia:.32,sound:{kind:"w16",base:.95}},trans:{label:"7-Gang-Doppelkupplung (DSG)",gears:7,shift:.15,first:100,top:440},drive:"AWD",front:.3,mass:1838,wf:.43,wheelbase:2.71,track:1.72,cg:.42,dims:{L:4.462,W:1.998,H:1.19},tire:{r:.351,mu:1.25,desc:"265/680 R500 \xB7 365/710 R540 (PAX)"},aero:{cd:.36,A:2.07,clA:.5,bal:.42},vmax:431,vmaxNote:"Rekordfahrt 2010",z100:"2,5 s",z200:"6,7 s",look:{style:"veyron",color:"#141414",accent:"#d36a1d",wing:"active"}}),Ze({id:"actros",maker:"Mercedes-Benz",name:"Actros 1863 LS Sattelzug",year:2023,cat:"Lkw (40 t)",country:"DE",engine:{kind:"diesel",layout:"R6 OM 473 (15,6 l)",displacement:15600,cylinders:6,aspiration:"Turbo + Turbo-Compound",turbos:1,maxBoost:2.8,idle:550,redline:1800,limiter:1900,powerKW:460,powerRpm:1600,peakTorque:3e3,torqueFrom:1100,torqueTo:1300,spool:1,naFrac:.45,inertia:3.2,lowFrac:.55,sound:{kind:"diesel6",base:1}},trans:{label:"12-Gang Mercedes PowerShift 3",gears:12,shift:.45,first:6,top:96,final:2.533,spread:.97},drive:"RWD",mass:4e4,wf:.25,wheelbase:3.7,track:2.05,cg:1.4,dims:{L:6.1,W:2.5,H:3.9},tire:{r:.52,mu:.85,desc:"315/70 R22.5 \xB7 315/70 R22.5"},aero:{cd:.55,A:10.2,clA:0,bal:.5},vmax:89,vmaxNote:"Lkw-Begrenzer (EU)",z100:"\u2013",z200:"\u2013",truck:{trailers:[{len:13.6,hitch:.6,axleBack:10.5,kind:"curtain",color:"#e4e4e4"}],cab:"eu"},look:{style:"truck-eu",color:"#d8d8d8",accent:"#1f2d4d"}}),Ze({id:"roadtrain",maker:"Kenworth",name:"T909 Road Train (3 Anh\xE4nger)",year:2022,cat:"Road Train (\u2248 110 t)",country:"AU",engine:{kind:"diesel",layout:"R6 Cummins X15 (15 l)",displacement:14900,cylinders:6,aspiration:"Turbo (VGT)",turbos:1,maxBoost:2.6,idle:600,redline:2e3,limiter:2100,powerKW:447,powerRpm:1800,peakTorque:2779,torqueFrom:1e3,torqueTo:1200,spool:1.1,naFrac:.45,inertia:3.4,lowFrac:.55,sound:{kind:"diesel6us",base:1}},trans:{label:"18-Gang Eaton Fuller (RTLO-22918B)",gears:18,shift:.55,first:4.5,top:108,final:3.9,spread:.98},drive:"RWD",mass:11e4,wf:.1,wheelbase:5.6,track:2.05,cg:1.6,dims:{L:8.6,W:2.5,H:4.1},tire:{r:.52,mu:.8,desc:"11R22.5"},aero:{cd:.75,A:10.5,clA:0,bal:.5},vmax:100,vmaxNote:"Road-Train-Limit (NT)",z100:"\u2013",z200:"\u2013",truck:{trailers:[{len:13.2,hitch:.9,axleBack:10,kind:"tipper",color:"#b9b9b9"},{len:13.2,hitch:1.2,axleBack:10,kind:"tipper",color:"#b9b9b9",dolly:3.2},{len:13.2,hitch:1.2,axleBack:10,kind:"tipper",color:"#b9b9b9",dolly:3.2}],cab:"us"},look:{style:"truck-us",color:"#a1161b",accent:"#e3e3e3"}})];for(let s of Ui){let t=s.engine;if(t.kind==="ev"){let n=[];for(let i=0;i<=40;i++){let r=t.redline*1.04*i/40,a=Math.max(1,r*2*Math.PI/60);n.push([Math.round(r),Math.round(Math.min(t.peakTorque,t.powerKW*1e3/a))])}t.curve=n}else t.curve=Cg(t);let e=Rg(s.trans.gears,s.trans.first,s.trans.top,t.redline,s.tire.r,s.trans.final||3.5,s.trans.spread||.86);s.trans.ratios=e.ratios,s.trans.final=e.final,s.trans.reverse=s.trans.ratios[0]*1.05,s.ps=Math.round(t.powerKW*1.35962)}function yo(s,t){let e=s.curve;if(t<=e[0][0])return e[0][1];for(let n=1;n<e.length;n++)if(t<=e[n][0]){let i=(t-e[n-1][0])/(e[n][0]-e[n-1][0]);return e[n-1][1]+(e[n][1]-e[n-1][1])*i}return e[e.length-1][1]}function vo(s){return Ui.find(t=>t.id===s)||Ui[0]}var Oi=9.81,Du=1.225,rc=14,ac=1.45,ic=Math.tan(Math.PI/(2*ac))/rc,sn=(s,t,e)=>s<t?t:s>e?e:s,sc=(s,t,e)=>{let n=sn((e-s)/(t-s),0,1);return n*n*(3-2*n)},Mo=class{constructor(t){this.spec=t;let e=t;this.m=e.mass,this.L=e.wheelbase,this.a=this.L*(1-e.wf),this.b=this.L*e.wf,this.Iz=this.m*this.a*this.b*(e.truck?1.6:1.05),this.r=e.tire.r,this.mu=e.tire.mu,this.isTruck=!!e.truck,this.ev=e.engine.kind==="ev",this.turbo=e.engine.turbos>0,this.maxSteer=e.truck?.62:.58,this.state(),this.trailers=[],e.truck&&this._initTrailers()}state(){this.x=0,this.z=0,this.y=0,this.vy=0,this.theta=0,this.u=0,this.v=0,this.yawRate=0,this.steer=0,this.delta=0,this.rpm=this.spec.engine.idle||0,this.gear=1,this.boost=0,this.shiftT=0,this.nextGear=1,this.ax=0,this.ay=0,this.pitch=0,this.roll=0,this.dynPitch=0,this.dynRoll=0,this.wheelRot=0,this.slipF=0,this.slipR=0,this.spin=0,this.tcActive=!1,this.escActive=!1,this.absActive=!1,this.limiter=!1,this.limiterHit=!1,this.events=[],this.throttle=0,this.brake=0,this.revTimer=0,this.airborne=!1,this.onRoad=null,this.surface="road",this.lastThrottle=0,this.engineBrake=0,this.odometer=0,this.crash=0}_initTrailers(){this.trailers=this.spec.truck.trailers.map(t=>({...t,ax:0,az:0,hx:0,hz:0,phi:0}))}reset(t,e,n,i){this.state(),this.x=t,this.z=e,this.y=n,this.theta=i,this.rpm=this.spec.engine.idle;let a=t-Math.cos(i)*(this.b+0),o=e+Math.sin(i)*(this.b+0);for(let l of this.trailers)a+=Math.cos(i)*l.hitch,o-=Math.sin(i)*l.hitch,l.hx=a,l.hz=o,l.ax=a-Math.cos(i)*l.axleBack,l.az=o+Math.sin(i)*l.axleBack,l.phi=i,a=l.ax-Math.cos(i)*(l.dolly||.5),o=l.az+Math.sin(i)*(l.dolly||.5)}get speed(){return Math.hypot(this.u,this.v)}get kmh(){return this.u*3.6}get fx(){return Math.cos(this.theta)}get fz(){return-Math.sin(this.theta)}get vx(){return this.u*Math.cos(this.theta)-this.v*Math.sin(this.theta)}get vz(){return-this.u*Math.sin(this.theta)-this.v*Math.cos(this.theta)}gearRatio(t=this.gear){let e=this.spec.trans;return t>0?e.ratios[t-1]*e.final:t<0?-e.reverse*e.final:0}_engineTorque(t,e){let n=this.spec.engine,i=yo(n,t);this.turbo&&(i*=n.naFrac+(1-n.naFrac)*this.boost);let r=this.ev?0:n.peakTorque*(.05+.1*t/n.redline),a=e*i-(1-e)*r;return this.isTruck&&e<.05&&t>1050?(a-=n.peakTorque*.35,this.engineBrake=1):this.engineBrake=0,this.ev&&e<.05&&(a=-n.peakTorque*.12*sc(1,8,Math.abs(this.u))),a}step(t,e,n,i){let r=this.spec,a=r.engine,o=r.trans;this.events.length=0;let l=e.throttle,c=e.brake,u=Math.abs(this.u),f=Math.min(this.maxSteer,this.mu*Oi*this.L/Math.max(1,u*u)+ic*1.05),d=sn(e.steer,-1,1),h=Math.abs(d)<Math.abs(this.steer)||Math.sign(d)!==Math.sign(this.steer)?5.5:e.analog?12:2.6;if(this.steer+=sn(d-this.steer,-h*t,h*t),this.delta=-this.steer*f,i.autoGear&&(this.gear>=1&&u<.6&&c>.5&&l<.05?(this.revTimer+=t,this.revTimer>.35&&(this.gear=-1,this.revTimer=0)):this.gear===-1&&u<.6&&l>.5&&c<.05?(this.revTimer+=t,this.revTimer>.2&&(this.gear=1,this.revTimer=0)):this.revTimer=0),this.gear===-1){let W=l;l=c,c=W}this.throttle=l,this.brake=c,e.shiftUp&&this.shiftT<=0&&this._shift(Math.min(o.gears,this.gear<1?1:this.gear+1),i),e.shiftDown&&this.shiftT<=0&&this._shift(this.gear<=1?u<2?-1:1:this.gear-1,i);let g=this.u/this.r*60/(2*Math.PI),y=this.gearRatio(),p=Math.abs(g*y);if(this.shiftT>0){this.shiftT-=t;let W=Math.abs(g*this.gearRatio(this.nextGear));this.rpm+=(Math.max(a.idle,W)-this.rpm)*Math.min(1,t*18),this.shiftT<=0&&(this.gear=this.nextGear)}if(this.turbo){let W=sc(a.idle*1.3,Math.max(a.idle*2,a.torqueFrom*.92),this.rpm),nt=l*W,it=nt>this.boost?a.spool:.25;this.lastThrottle>.6&&l<.2&&this.boost>.45&&(this.events.push({type:"bov",amount:this.boost}),this.boost*=.5),this.boost+=(nt-this.boost)*Math.min(1,t/it)}if(i.autoGear&&this.gear>=1&&this.shiftT<=0&&!this.ev){let W=a.redline*(.62+.36*sn(l*1.2,0,1));if(this.rpm>W&&this.gear<o.gears&&!this.airborne)this._shift(this.gear+1,i);else if(this.gear>1){let nt=a.redline*(.28+.32*l)+(this.isTruck?250:0),it=Math.abs(g*this.gearRatio(this.gear-1));this.rpm<nt&&it<a.redline*.9?this._shift(this.gear-1,i):c>.3&&it<a.redline*.72&&it>a.idle*1.6&&this._shift(this.gear-1,i)}}let m=1,x;if(this.gear===0||this.shiftT>0)m=0,x=this.rpm;else if(this.ev)x=p;else{let W=a.idle*1.2+(Math.min(a.redline*.55,Math.max(a.torqueFrom,a.idle*2.5)+a.redline*.08)-a.idle*1.2)*l;p<W&&l>.02?(m=.5,x=Math.max(p,this.rpm+(W-this.rpm)*Math.min(1,t*8))):p<a.idle?(m=l>.02?.5:0,x=Math.max(a.idle,p)):x=p*(1+this.spin)}let M=this._engineTorque(Math.max(x,a.idle||1),l);this.limiterHit=!1,x>=a.limiter&&(M=Math.min(M,-a.peakTorque*.1),this.limiterHit=!0);let v=r.vmax/3.6;if(this.u>v&&this.gear>0&&(M=Math.min(M,0)),this.u<-9&&this.gear<0&&(M=Math.min(M,0)),m===0){let W=this._engineTorque(this.rpm,this.shiftT>0?0:l);this.rpm+=W/a.inertia*t*60/(2*Math.PI)*.35,this.rpm=sn(this.rpm,a.idle,a.limiter*1.01),this.rpm>=a.limiter&&(this.limiterHit=!0),M=(this.shiftT>0,0)}else this.rpm=sn(x,a.idle,a.limiter*1.02);this.ev&&(this.rpm=sn(p,0,a.limiter));let T=this.isTruck?.93:.9,w=M*y*T/this.r*m;m===.5&&(w=M*Math.sign(y)*Math.abs(y)*T/this.r);let _=n?n.groundAt(this.x,this.z,this.y,this._gnd||(this._gnd={})):{h:0,known:!0,edge:null},S=_.edge;this.onRoad=S;let C=this.mu;S?S.slot===5?(C*=.75,this.surface="gravel"):this.surface="road":(C*=this.isTruck?.7:.62,this.surface="grass");let R=0;if(n&&_.known){let W=this.fx,nt=this.fz,it=Math.max(1.2,this.L*.6),K=n.groundAt(this.x+W*it,this.z+nt*it,this.y+1,this._g1||(this._g1={})),J=n.groundAt(this.x-W*it,this.z-nt*it,this.y+1,this._g2||(this._g2={}));K.known&&J.known&&(R=sn((K.h-J.h)/(2*it),-.5,.5));let ot=-Math.sin(this.theta),L=-Math.cos(this.theta),Z=r.track*.5,Y=n.groundAt(this.x+ot*Z,this.z+L*Z,this.y+1,this._g3||(this._g3={})),at=n.groundAt(this.x-ot*Z,this.z-L*Z,this.y+1,this._g4||(this._g4={})),et=Y.known&&at.known?sn((Y.h-at.h)/(2*Z),-.4,.4):0;this.pitch+=(Math.atan(R)-this.pitch)*Math.min(1,t*10),this.roll+=(Math.atan(et)-this.roll)*Math.min(1,t*10)}let I=.5*Du*r.aero.clA*this.u*this.u,D=this.m*Oi*Math.cos(Math.atan(R)),B=this.m*this.ax*r.cg/this.L,P=D*r.wf-B+I*r.aero.bal,k=D*(1-r.wf)+B+I*(1-r.aero.bal);P=Math.max(P,D*.08),k=Math.max(k,D*.08),this.airborne&&(P=0,k=0);let q=r.drive==="AWD"?r.front||.35:r.drive==="FWD"?1:0,O=w*q,j=w*(1-q);this.tcActive=!1;let H=C*1.12*(r.tf||1),$=C*P,tt=C*k,mt=H*P,wt=H*k,Q=!1,ct=!1;if(r.drive==="AWD"){if(Math.abs(O)>mt&&Math.abs(j)<wt){let W=Math.abs(O)-mt;O=Math.sign(O)*mt,j+=Math.sign(j||O)*Math.min(W,wt-Math.abs(j))}else if(Math.abs(j)>wt&&Math.abs(O)<mt){let W=Math.abs(j)-wt;j=Math.sign(j)*wt,O+=Math.sign(O||j)*Math.min(W,mt-Math.abs(O))}}Math.abs(O)>mt&&(i.tc?(O=Math.sign(O)*mt*.97,this.tcActive=!0):(O=Math.sign(O)*mt*.85,Q=!0)),Math.abs(j)>wt&&(i.tc?(j=Math.sign(j)*wt*.97,this.tcActive=!0):(j=Math.sign(j)*wt*.85,ct=!0));let yt=Q||ct?Math.min(.8,(Math.abs(w)-(mt+wt)*.85)/Math.max(1,Math.abs(w))):0;this.spin+=((Q||ct?Math.max(.15,yt):0)-this.spin)*Math.min(1,t*6);let At=0,lt=0;if(this.absActive=!1,c>0&&u>.05){let W=c*(this.isTruck?.65:1.35)*this.m*Oi+c*I*.9;At=W*(this.isTruck?.5:.62),lt=W-At,At>mt*.98&&(At=mt*.98,this.absActive=!0),lt>wt*.98&&(lt=wt*.98,this.absActive=!0)}let Rt=1;e.handbrake&&(lt=Math.max(lt,tt*.85),Rt=.35);let te=Math.sign(this.u)||1,Ct=O-At*te,$t=j-lt*te,Jt=Math.abs(this.u)<.8?.8*te:this.u,kt=Math.cos(this.delta),It=Math.sin(this.delta),Qt=Jt*kt+(this.v+this.a*this.yawRate)*It,ie=-Jt*It+(this.v+this.a*this.yawRate)*kt,qt=-Math.atan2(ie,Math.abs(Qt)),Se=-Math.atan2(this.v-this.b*this.yawRate,Math.abs(Jt)),ue=Math.sqrt(Math.max(0,$*$-(Ct/1.12)**2)),Be=Math.sqrt(Math.max(0,(tt*Rt)**2-($t/1.12)**2))*(ct?.55:1),Ve=ue*Math.sin(ac*Math.atan(rc*qt))*(Q?.6:1),$e=Be*Math.sin(ac*Math.atan(rc*Se));this.slipF=Math.abs(qt)/ic,this.slipR=Math.abs(Se)/ic;let F=.5*Du*r.aero.cd*r.aero.A*this.u*Math.abs(this.u),tn=(this.isTruck?.0065:.012)*this.m*Oi*(S?1:3)*Math.tanh(this.u*2),de=this.m*Oi*Math.sin(Math.atan(R)),oe=Ct*kt-Ve*It+$t-F-tn-de,ut=Ct*It+Ve*kt+$e,_e=this.a*(Ct*It+Ve*kt)-this.b*$e;if(this.airborne&&(oe=-F,ut=0,_e=0),this.escActive=!1,i.esc&&u>4&&!this.airborne){let W=this.u*Math.tan(this.delta)/this.L,nt=C*Oi/Math.max(u,1),it=sn(W,-nt,nt),K=this.yawRate-it;(Math.abs(K)>.12||Math.abs(this.v)>.12*u+.8)&&(_e-=K*this.Iz*6,ut-=this.v*this.m*1.2,oe>0&&(oe*=.6),this.escActive=!0)}let Lt=oe/this.m,Ut=ut/this.m;this.u+=(Lt+this.v*this.yawRate)*t,this.v+=(Ut-this.u*this.yawRate)*t,this.yawRate+=_e/this.Iz*t;let A=1-sc(1,4,u);if(A>0){let W=this.u*Math.tan(this.delta)/this.L;this.yawRate+=(W-this.yawRate)*A,this.v*=1-A*Math.min(1,t*20)}u<.08&&l<.02&&(c>0||Math.abs(w)<50)&&(this.u*=.5,Math.abs(this.u)<.02&&(this.u=0)),c>0&&u<.3&&Math.sign(this.u)!==Math.sign(w||this.u)&&(this.u*=.7),this.ax+=(Lt-this.ax)*Math.min(1,t*8),this.ay+=(this.u*this.yawRate-this.ay)*Math.min(1,t*8),this.theta+=this.yawRate*t;let b=this.vx,z=this.vz;this.x+=b*t,this.z+=z*t,this.odometer+=Math.hypot(b,z)*t,this.wheelRot+=this.u/this.r*t*(ct?1+this.spin*3:1),this.lastThrottle=l;let st=n?n.groundAt(this.x,this.z,this.y,this._gnd):{h:0,known:!0};if(st.known){let W=st.h;if(this.y>W+.3||this.airborne&&this.y>W)this.vy-=Oi*t,this.y+=this.vy*t,this.y<=W?(this.vy<-4&&this.events.push({type:"land",v:-this.vy}),this.y=W,this.vy=0,this.airborne=!1):this.airborne=!0;else{let nt=sn((W-this.y)/t,-12,12);this.vy+=(nt-this.vy)*Math.min(1,t*12),u<20&&(this.vy=Math.min(this.vy,.5)),this.y=W,this.airborne=!1,this.vy>2.5&&(this.y=W+.001)}}if(this.dynPitch+=(sn(-this.ax*.006,-.05,.05)-this.dynPitch)*Math.min(1,t*6),this.dynRoll+=(sn(this.ay*.0045,-.06,.06)-this.dynRoll)*Math.min(1,t*6),S&&n&&!this.airborne){let W=S.width/2,nt=S.brunnel==="tunnel"||S.brunnel==="bridge"||i.rails&&(S.cls==="motorway"||S.cls==="trunk"&&S.oneway)&&!S.ramp,it=W+(S.brunnel==="tunnel"?.6:.05)-r.dims.W*.5;if(nt&&Math.abs(_.lateral)>it&&!this._insideOther(n,_)){let K=S.pts,J=_.seg,ot=K[J*3+3]-K[J*3],L=K[J*3+5]-K[J*3+2],Z=Math.hypot(ot,L)||1;ot/=Z,L/=Z;let Y=-L,at=ot,et=Math.sign(_.lateral),ht=Math.abs(_.lateral)-it;this.x-=Y*et*ht,this.z-=at*et*ht;let Tt=this.vx,Gt=this.vz,rt=(Tt*Y+Gt*at)*et;if(rt>0){let Pt=Tt-Y*et*rt*1.25,Ht=Gt-at*et*rt*1.25;this._setWorldVel(Pt*.985,Ht*.985),rt>3&&this.events.push({type:"scrape",v:rt}),this.yawRate*=.6}}}if(n&&i.collide){let W=Math.min(r.dims.W*.55,1.3),nt=this.fx,it=this.fz,K=Math.max(0,r.dims.L/2-W);for(let J of[K,0,-K]){let ot=this.x+nt*J,L=this.z+it*J,Z=n.collideBuildings(ot,L,W,this.y+.5);if(Z){this.x+=Z.nx*Z.depth,this.z+=Z.nz*Z.depth;let Y=this.vx,at=this.vz,et=Y*Z.nx+at*Z.nz;et<0&&(this._setWorldVel((Y-Z.nx*et*1.3)*.8,(at-Z.nz*et*1.3)*.8),-et>2&&(this.events.push({type:"crash",v:-et}),this.crash=Math.max(this.crash,-et)),this.yawRate*=.5)}}}this.crash*=Math.exp(-t*2),this._updateTrailers(t)}_insideOther(t,e){let n=t._segsNear(this.x,this.z,this._tmp||(this._tmp=[]));for(let{e:i,i:r}of n){if(i===e.edge)continue;let a=i.pts,o=a[r*3],l=a[r*3+2],c=a[r*3+3],u=a[r*3+5],f=c-o,d=u-l,h=f*f+d*d,g=h>0?((this.x-o)*f+(this.z-l)*d)/h:0;g=sn(g,0,1);let y=Math.hypot(o+f*g-this.x,l+d*g-this.z),p=a[r*3+1]+(a[r*3+4]-a[r*3+1])*g;if(y<i.width/2+.3&&Math.abs(p-this.y)<1.5)return!0}return!1}_setWorldVel(t,e){let n=Math.cos(this.theta),i=Math.sin(this.theta);this.u=t*n-e*i,this.v=-t*i-e*n}_shift(t,e){if(t===this.gear)return;let n=this.spec.trans;if(t>n.gears)return;let i=t>this.gear;this.nextGear=t,this.shiftT=t===-1||this.gear===-1?.3:n.shift,this.shiftT<=1e-4&&(this.gear=t,this.shiftT=0),this.events.push({type:"shift",up:i,gear:t,rpm:this.rpm}),i&&this.turbo&&this.throttle>.7&&this.events.push({type:"bov",amount:this.boost*.6}),!i&&e&&this.throttle<.2&&!this.isTruck&&!this.ev&&this.events.push({type:"blip"})}_updateTrailers(t){if(!this.trailers.length)return;let e=Math.cos(this.theta),n=Math.sin(this.theta),i=this.x-e*this.b,r=this.z+n*this.b;for(let a of this.trailers){i+=e*a.hitch*(a===this.trailers[0]?1:0),r-=n*a.hitch*(a===this.trailers[0]?1:0),a.hx=i,a.hz=r;let o=a.hx-a.ax,l=a.hz-a.az,c=Math.hypot(o,l)||1;a.ax=a.hx-o/c*a.axleBack,a.az=a.hz-l/c*a.axleBack,o=a.hx-a.ax,l=a.hz-a.az,a.phi=Math.atan2(-l,o);let u=Math.cos(a.phi),f=Math.sin(a.phi);i=a.ax-u*(a.len-a.axleBack-.5+(a.dolly||0)),r=a.az+f*(a.len-a.axleBack-.5+(a.dolly||0))}}};var gs=class s extends Ft{constructor(){let t=s.SkyShader,e=new pn({name:t.name,uniforms:ro.clone(t.uniforms),vertexShader:t.vertexShader,fragmentShader:t.fragmentShader,side:He,depthWrite:!1});super(new Me(1,1,1),e),this.isSky=!0}};gs.SkyShader={name:"SkyShader",uniforms:{turbidity:{value:2},rayleigh:{value:1},mieCoefficient:{value:.005},mieDirectionalG:{value:.8},sunPosition:{value:new U},cloudScale:{value:2e-4},cloudSpeed:{value:2e-5},cloudCoverage:{value:.4},cloudDensity:{value:.4},cloudElevation:{value:.5},showSunDisc:{value:1},time:{value:0}},vertexShader:`
		uniform vec3 sunPosition;
		uniform float rayleigh;
		uniform float turbidity;
		uniform float mieCoefficient;

		varying vec3 vWorldPosition;
		varying vec3 vSunDirection;
		varying float vSunfade;
		varying vec3 vBetaR;
		varying vec3 vBetaM;
		varying float vSunE;

		// constants for atmospheric scattering
		const float e = 2.71828182845904523536028747135266249775724709369995957;
		const float pi = 3.141592653589793238462643383279502884197169;

		// wavelength of used primaries, according to preetham
		const vec3 lambda = vec3( 680E-9, 550E-9, 450E-9 );
		// this pre-calculation replaces older TotalRayleigh(vec3 lambda) function:
		// (8.0 * pow(pi, 3.0) * pow(pow(n, 2.0) - 1.0, 2.0) * (6.0 + 3.0 * pn)) / (3.0 * N * pow(lambda, vec3(4.0)) * (6.0 - 7.0 * pn))
		const vec3 totalRayleigh = vec3( 5.804542996261093E-6, 1.3562911419845635E-5, 3.0265902468824876E-5 );

		// mie stuff
		// K coefficient for the primaries
		const float v = 4.0;
		const vec3 K = vec3( 0.686, 0.678, 0.666 );
		// MieConst = pi * pow( ( 2.0 * pi ) / lambda, vec3( v - 2.0 ) ) * K
		const vec3 MieConst = vec3( 1.8399918514433978E14, 2.7798023919660528E14, 4.0790479543861094E14 );

		// earth shadow hack
		// cutoffAngle = pi / 1.95;
		const float cutoffAngle = 1.6110731556870734;
		const float steepness = 1.5;
		const float EE = 1000.0;

		float sunIntensity( float zenithAngleCos ) {
			zenithAngleCos = clamp( zenithAngleCos, -1.0, 1.0 );
			return EE * max( 0.0, 1.0 - pow( e, -( ( cutoffAngle - acos( zenithAngleCos ) ) / steepness ) ) );
		}

		vec3 totalMie( float T ) {
			float c = ( 0.2 * T ) * 10E-18;
			return 0.434 * c * MieConst;
		}

		void main() {

			vec4 worldPosition = modelMatrix * vec4( position, 1.0 );
			vWorldPosition = worldPosition.xyz;

			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
			gl_Position.z = gl_Position.w; // set z to camera.far

			vSunDirection = normalize( sunPosition );

			vSunE = sunIntensity( vSunDirection.y );

			vSunfade = 1.0 - clamp( 1.0 - exp( ( sunPosition.y / 450000.0 ) ), 0.0, 1.0 );

			float rayleighCoefficient = rayleigh - ( 1.0 * ( 1.0 - vSunfade ) );

			// extinction (absorption + out scattering)
			// rayleigh coefficients
			vBetaR = totalRayleigh * rayleighCoefficient;

			// mie coefficients
			vBetaM = totalMie( turbidity ) * mieCoefficient;

		}`,fragmentShader:`
		varying vec3 vWorldPosition;
		varying vec3 vSunDirection;
		varying vec3 vBetaR;
		varying vec3 vBetaM;
		varying float vSunE;

		uniform float mieDirectionalG;
		uniform float cloudScale;
		uniform float cloudSpeed;
		uniform float cloudCoverage;
		uniform float cloudDensity;
		uniform float cloudElevation;
		uniform float showSunDisc;
		uniform float time;

		// gradient at a lattice corner; sinless hash so every GPU produces the same clouds
		vec2 gradient( vec2 i ) {
			vec3 p = fract( i.xyx * vec3( 0.1031, 0.1030, 0.0973 ) );
			p += dot( p, p.yzx + 33.33 );
			return fract( ( p.xx + p.yz ) * p.zy ) * 2.0 - 1.0;
		}

		// 2D gradient noise: isotropic lobes like Perlin at value-noise cost
		float noise( vec2 p ) {
			vec2 i = floor( p );
			vec2 f = fract( p );
			vec2 u = f * f * f * ( f * ( f * 6.0 - 15.0 ) + 10.0 ); // quintic fade
			float a = dot( gradient( i ), f );
			float b = dot( gradient( i + vec2( 1.0, 0.0 ) ), f - vec2( 1.0, 0.0 ) );
			float c = dot( gradient( i + vec2( 0.0, 1.0 ) ), f - vec2( 0.0, 1.0 ) );
			float d = dot( gradient( i + vec2( 1.0, 1.0 ) ), f - vec2( 1.0, 1.0 ) );
			return mix( mix( a, b, u.x ), mix( c, d, u.x ), u.y ) * 1.6; // ~[-1,1]
		}

		// fbm; per-octave drift makes clouds billow instead of scrolling as a rigid stamp
		float fbm( vec2 p, float drift ) {
			float result = 0.0;
			float amplitude = 1.0;
			for ( int i = 0; i < 4; i ++ ) {
				result += amplitude * noise( p );
				amplitude *= 0.5;
				p = p * 2.0 + drift;
			}
			return result;
		}

		// constants for atmospheric scattering
		const float pi = 3.141592653589793238462643383279502884197169;

		const float n = 1.0003; // refractive index of air
		const float N = 2.545E25; // number of molecules per unit volume for air at 288.15K and 1013mb (sea level -45 celsius)

		// optical length at zenith for molecules
		const float rayleighZenithLength = 8.4E3;
		const float mieZenithLength = 1.25E3;
		// 66 arc seconds -> degrees, and the cosine of that
		const float sunAngularDiameterCos = 0.999956676946448443553574619906976478926848692873900859324;

		// 3.0 / ( 16.0 * pi )
		const float THREE_OVER_SIXTEENPI = 0.05968310365946075;
		// 1.0 / ( 4.0 * pi )
		const float ONE_OVER_FOURPI = 0.07957747154594767;

		float rayleighPhase( float cosTheta ) {
			return THREE_OVER_SIXTEENPI * ( 1.0 + pow( cosTheta, 2.0 ) );
		}

		float hgPhase( float cosTheta, float g ) {
			float g2 = pow( g, 2.0 );
			float inverse = 1.0 / pow( 1.0 - 2.0 * g * cosTheta + g2, 1.5 );
			return ONE_OVER_FOURPI * ( ( 1.0 - g2 ) * inverse );
		}

		void main() {

			vec3 direction = normalize( vWorldPosition - cameraPosition );

			// optical length
			// cutoff angle at 90 to avoid singularity in next formula.
			float zenithAngle = acos( max( 0.0, direction.y ) );
			float inverse = 1.0 / ( cos( zenithAngle ) + 0.15 * pow( 93.885 - ( ( zenithAngle * 180.0 ) / pi ), -1.253 ) );
			float sR = rayleighZenithLength * inverse;
			float sM = mieZenithLength * inverse;

			// combined extinction factor
			vec3 Fex = exp( -( vBetaR * sR + vBetaM * sM ) );

			// in scattering
			float cosTheta = dot( direction, vSunDirection );

			float rPhase = rayleighPhase( cosTheta * 0.5 + 0.5 );
			vec3 betaRTheta = vBetaR * rPhase;

			float mPhase = hgPhase( cosTheta, mieDirectionalG );
			vec3 betaMTheta = vBetaM * mPhase;

			vec3 Lin = pow( vSunE * ( ( betaRTheta + betaMTheta ) / ( vBetaR + vBetaM ) ) * ( 1.0 - Fex ), vec3( 1.5 ) );
			Lin *= mix( vec3( 1.0 ), pow( vSunE * ( ( betaRTheta + betaMTheta ) / ( vBetaR + vBetaM ) ) * Fex, vec3( 1.0 / 2.0 ) ), clamp( pow( 1.0 - vSunDirection.y, 5.0 ), 0.0, 1.0 ) );

			// nightsky
			float theta = acos( direction.y ); // elevation --> y-axis, [-pi/2, pi/2]
			float phi = atan( direction.z, direction.x ); // azimuth --> x-axis [-pi/2, pi/2]
			vec2 uv = vec2( phi, theta ) / vec2( 2.0 * pi, pi ) + vec2( 0.5, 0.0 );
			vec3 L0 = vec3( 0.1 ) * Fex;

			// composition + solar disc
			float sundisc = clamp( ( cosTheta - sunAngularDiameterCos ) * 50000.0, 0.0, 1.0 ) * showSunDisc;
			vec3 sundiscColor = ( 760.0 * sundisc ) * min( vSunE * Fex, 80.0 );

			vec3 texColor = ( Lin + L0 ) * 0.04 + sundiscColor + vec3( 0.0, 0.0003, 0.00075 );

			// Clouds
			if ( direction.y > 0.0 && cloudCoverage > 0.0 ) {

				// Project to cloud plane (higher elevation = clouds appear lower/closer)
				float elevation = mix( 1.0, 0.1, cloudElevation );
				vec2 cloudUV = direction.xz / ( direction.y * elevation );
				cloudUV *= cloudScale;
				cloudUV += time * cloudSpeed;

				// Cloud density field
				float evolve = time * cloudSpeed * 300.0;
				float cloudNoise = clamp( fbm( cloudUV * 1000.0, evolve ) * 0.7 + 0.5, 0.0, 1.0 );

				// Large-scale coverage variation: clear gaps next to dense banks
				float region = noise( cloudUV * 300.0 ) * 0.37 + 0.5;
				float cov = clamp( cloudCoverage + ( region - 0.5 ) * 0.6, 0.0, 1.0 );

				// Carve clouds where noise rises above the coverage level
				float threshold = 1.0 - cov;
				float cloudMask = smoothstep( threshold, threshold + 0.3, cloudNoise );

				// Fade clouds near horizon (adjusted by elevation)
				float horizonFade = smoothstep( 0.0, 0.03 + 0.06 * cloudElevation, direction.y );
				cloudMask *= horizonFade;

				// Cloud lighting from the sky's own radiance
				float dayFactor = smoothstep( -0.08, 0.3, vSunDirection.y );
				vec3 sunColor = vSunE * Fex * 0.22 * 0.04; // 0.22 ~ albedo/pi, 0.04 = exposure; the aerial composite adds the eye-leg extinction
				vec3 skyAmbient = Lin * 0.04 + vec3( 0.0, 0.0003, 0.00075 );

				// Beer-powder self-shadow from the sampled density
				float depth = max( 0.0, cloudNoise - threshold );
				float beer = exp( depth * -4.0 );
				float powder = 1.0 - beer * beer; // beer*beer == exp(-8*depth)
				float shade = mix( 0.45, 1.0, clamp( beer * powder * 2.6, 0.0, 1.0 ) ); // 2.6 = 1/0.385, normalizes beer*powder peak to 1

				// Henyey-Greenstein forward lobe ( g = 0.7 ): silver lining on rims toward the sun
				float silver = clamp( 0.51 / pow( 1.49 - cosTheta * 1.4, 1.5 ), 0.0, 3.0 ); // 0.51=1-g^2, 1.49=1+g^2, 1.4=2g
				float edge = cloudMask * ( 1.0 - cloudMask ) * 4.0;

				vec3 cloudColor = skyAmbient + sunColor * shade;
				cloudColor += sunColor * silver * edge * 0.6;
				cloudColor *= max( dayFactor, 0.03 );

				// Cloud opacity via Beer's law: density sets how solid the clouds get
				float alpha = ( 1.0 - exp( depth * cloudDensity * -12.0 ) ) * horizonFade;

				// Occlude the sun disc/glow behind opaque cloud
				texColor -= L0 * 0.04 * alpha;

				// Composite through the atmosphere so distant clouds dissolve into haze
				vec3 cloudAerial = mix( texColor, cloudColor, Fex );
				texColor = mix( texColor, cloudAerial, alpha );

			}

			gl_FragColor = vec4( texColor, 1.0 );

			#include <tonemapping_fragment>
			#include <colorspace_fragment>

		}`};var dr=(s,t,e)=>{let n=Math.max(0,Math.min(1,(e-s)/(t-s)));return n*n*(3-2*n)},So=class{constructor(t,e){this.renderer=t,this.scene=e,this.sky=new gs,this.sky.scale.setScalar(13e3),this.sky.frustumCulled=!1,this.sky.renderOrder=-10,e.add(this.sky);let n=this.sky.material.uniforms;n.turbidity.value=3,n.rayleigh.value=1.6,n.mieCoefficient.value=.004,n.mieDirectionalG.value=.82,n.cloudCoverage&&(n.cloudCoverage.value=.35,n.cloudDensity.value=.45,n.cloudElevation.value=.55),this.sun=new as(16777215,3),this.sun.castShadow=!0,this.sun.shadow.mapSize.set(2048,2048);let i=this.sun.shadow.camera;i.left=-90,i.right=90,i.top=90,i.bottom=-90,i.near=1,i.far=900,this.sun.shadow.bias=-4e-4,this.sun.shadow.normalBias=.6,e.add(this.sun),e.add(this.sun.target),this.moon=new as(10335487,0),e.add(this.moon),e.add(this.moon.target),this.hemi=new qs(12572927,5918784,.8),e.add(this.hemi),e.fog=new Ds(12110040,800,3e3);let r=2500,a=new Float32Array(r*3),o=new Float32Array(r*3),l=7,c=()=>(l=l*16807%2147483647)/2147483647;for(let f=0;f<r;f++){let d=c()*2-1,h=c()*Math.PI*2,g=Math.sqrt(1-d*d);a[f*3]=g*Math.cos(h)*6e3,a[f*3+1]=Math.abs(d)*6e3-300,a[f*3+2]=g*Math.sin(h)*6e3;let y=.4+c()*.6,p=c();o[f*3]=y*(p>.8?.8:1),o[f*3+1]=y*.95,o[f*3+2]=y*(p<.2?.8:1)}let u=new xe;u.setAttribute("position",new re(a,3)),u.setAttribute("color",new re(o,3)),this.stars=new Xn(u,new Pn({size:2,sizeAttenuation:!1,vertexColors:!0,transparent:!0,opacity:0,fog:!1,depthWrite:!1})),this.stars.frustumCulled=!1,this.stars.renderOrder=-9,e.add(this.stars),this.moonDisc=new Ft(new bi(48,32),new Cn({color:15921382,fog:!1,transparent:!0,opacity:0})),this.moonDisc.renderOrder=-9,this.moonDisc.material.depthWrite=!1,e.add(this.moonDisc),this.pmrem=new fs(t),this.envScene=new Mi,this.envSky=new gs,this.envSky.scale.setScalar(1e3),this.envSky.material.uniforms.showSunDisc.value=0,this.envScene.add(this.envSky),this.envRT=null,this.lastEnvSun=new U(0,-2,0),this.nightF=0,this.sunDir=new U(0,1,0),this.viewDist=3e3,this.weather="leicht",this.time=0}setWeather(t){this.weather=t;let e=this.sky.material.uniforms;if(!e.cloudCoverage)return;let n={klar:[0,.3,2.5],leicht:[.35,.45,3],bewoelkt:[.72,.65,6],dunst:[.5,.5,9]},i=n[t]||n.leicht;e.cloudCoverage.value=i[0],e.cloudDensity.value=i[1],e.turbidity.value=i[2],this.lastEnvSun.set(0,-2,0)}setViewDistance(t){this.viewDist=t}update(t,e,n,i,r,a,o=0){this.time+=t,this.sky.position.copy(r);let l=mu(e,n,i),c=l.altitude,u=l.azimuth,f=this.sunDir.set(-Math.sin(u)*Math.cos(c),Math.sin(c),Math.cos(u)*Math.cos(c)).normalize(),d=this.sky.material.uniforms;d.sunPosition.value.copy(f),d.time&&(d.time.value=this.time);let h=c*180/Math.PI,g=dr(-4,8,h),y=dr(18,2,h)*dr(-5,2,h);this.nightF=dr(3,-9,h);let p=d.cloudCoverage?d.cloudCoverage.value:.3,m=new vt().setRGB(1,.96-y*.32,.9-y*.55);this.sun.color.copy(m),this.sun.intensity=3.2*g*(1-p*.55)*(1-.92*o),this.sun.position.set(a.x+f.x*400,a.y+Math.max(f.y,.05)*400,a.z+f.z*400),this.sun.target.position.set(a.x,a.y,a.z),this.sun.visible=g>.01;let x=new vt(12375282),M=new vt(2768230);this.hemi.color.copy(M).lerp(x,g),this.hemi.groundColor.setRGB(.32*g+.03,.3*g+.03,.26*g+.04),this.hemi.intensity=(.5+.7*g+p*.25*g)*(1-.7*o);let v=gu(e,n,i),T=new U(-Math.sin(v.azimuth)*Math.cos(v.altitude),Math.sin(v.altitude),Math.cos(v.azimuth)*Math.cos(v.altitude)),w=1-Math.abs(v.phase-.5)*2,_=dr(-2,6,v.altitude*180/Math.PI);this.moon.intensity=.35*this.nightF*_*(.25+.75*w),this.moon.position.set(a.x+T.x*400,a.y+T.y*400,a.z+T.z*400),this.moon.target.position.set(a.x,a.y,a.z),this.moonDisc.position.set(r.x+T.x*5500,r.y+T.y*5500,r.z+T.z*5500),this.moonDisc.lookAt(r),this.moonDisc.material.opacity=this.nightF*_*(.35+.65*w),this.stars.position.copy(r),this.stars.material.opacity=this.nightF*(1-p*.8);let S=new vt(12767970),C=new vt(14723192),I=new vt(725536).clone().lerp(S,g).lerp(C,y*.55*g+y*.25);p>.6&&I.lerp(new vt(10134443).multiplyScalar(.3+.7*g),(p-.6)*1.5),this.scene.fog.color.copy(I);let D=this.viewDist;if(this.scene.fog.near=D*(this.weather==="dunst"?.15:.35),this.scene.fog.far=D*(this.weather==="dunst"?.75:1),this.renderer.toneMappingExposure=.55+.25*(1-g)+(p>.6?.1:0),this.lastEnvSun.distanceTo(f)>.02){this.lastEnvSun.copy(f);let B=this.envSky.material.uniforms;for(let k of["turbidity","rayleigh","mieCoefficient","mieDirectionalG","cloudCoverage","cloudDensity","cloudElevation","time"])B[k]&&d[k]&&(B[k].value=d[k].value);B.sunPosition.value.copy(f);let P=this.envRT;this.envRT=this.pmrem.fromScene(this.envScene,0,.1,5e3),this.scene.environment=this.envRT.texture,this.scene.environmentIntensity=.15+.45*g,P&&P.dispose()}return{altDeg:h,night:this.nightF,day:g}}followShadow(t,e,n){this.sun.castShadow=e;let i=this.sun.shadow.camera;i.right!==n&&(i.left=-n,i.right=n,i.top=n,i.bottom=-n,i.updateProjectionMatrix())}};var xs=(s,t,e)=>s<t?t:s>e?e:s,Nu={w16:{h:[1,.55,.42,.3,.22,.18,.12,.1,.07,.05],sub:.18,half:.1,rasp:.35,cut:1,q:1.2},v16:{h:[1,.7,.55,.42,.3,.24,.18,.14,.1,.08,.06],sub:.06,half:.04,rasp:.25,cut:1.5,q:2.2},v8flat:{h:[1,.8,.3,.45,.2,.25,.1,.12,.05],sub:.12,half:.08,rasp:.55,cut:1.25,q:1.6},v8cross:{h:[1,.5,.35,.25,.18,.12,.08],sub:.45,half:.55,rasp:.45,cut:.9,q:1},v12:{h:[1,.75,.6,.48,.36,.28,.2,.15,.1,.08,.05],sub:.05,half:.04,rasp:.3,cut:1.6,q:2.5},v12turbo:{h:[1,.6,.38,.26,.16,.1,.06],sub:.1,half:.06,rasp:.3,cut:.95,q:1.3},v6f1:{h:[1,.85,.65,.5,.38,.3,.22,.16,.12,.08],sub:.04,half:.05,rasp:.4,cut:1.8,q:3},diesel6:{h:[1,.7,.55,.5,.42,.35,.3,.25,.2,.18,.15,.12],sub:.3,half:.15,rasp:.9,cut:.6,q:.8},diesel6us:{h:[1,.8,.6,.52,.45,.38,.3,.25,.2,.16,.12],sub:.4,half:.2,rasp:1,cut:.65,q:.9}};function Pg(s,t=2){let e=s.createBuffer(1,s.sampleRate*t,s.sampleRate),n=e.getChannelData(0),i=0;for(let r=0;r<n.length;r++){let a=Math.random()*2-1;i=i*.6+a*.4,n[r]=i*1.6}return e}function Ig(s,t,e){let n=Math.floor(s.sampleRate*t),i=s.createBuffer(2,n,s.sampleRate);for(let r=0;r<2;r++){let a=i.getChannelData(r);for(let o=0;o<n;o++)a[o]=(Math.random()*2-1)*Math.pow(1-o/n,e)*(o<200?o/200:1)}return i}function Lg(s){let e=new Float32Array(1024);for(let n=0;n<1024;n++){let i=n*2/1024-1;e[n]=(1+s)*i/(1+s*Math.abs(i))}return e}var bo=class{constructor(){this.ctx=null,this.volume=.7,this.muted=!1,this.spec=null,this.t=0,this.limPhase=0}start(){if(this.ctx){this.ctx.state==="suspended"&&this.ctx.resume();return}let t=window.AudioContext||window.webkitAudioContext;if(!t)return;let e=this.ctx=new t;this.noiseBuf=Pg(e),this.master=e.createGain(),this.master.gain.value=this.volume;let n=e.createDynamicsCompressor();n.threshold.value=-14,n.ratio.value=4,n.attack.value=.004,n.release.value=.2,this.master.connect(n),n.connect(e.destination),this.dry=e.createGain(),this.dry.connect(this.master),this.reverb=e.createConvolver(),this.reverb.buffer=Ig(e,2.2,2.6),this.wet=e.createGain(),this.wet.gain.value=.03,this.reverb.connect(this.wet),this.wet.connect(this.master),this.bus=e.createGain(),this.bus.connect(this.dry),this.bus.connect(this.reverb),this._buildFixed(),this.spec&&this.setCar(this.spec)}_noiseSrc(){let t=this.ctx.createBufferSource();return t.buffer=this.noiseBuf,t.loop=!0,t.loopStart=Math.random(),t.start(0,Math.random()*1.5),t}_buildFixed(){let t=this.ctx;this.windSrc=this._noiseSrc(),this.windF=t.createBiquadFilter(),this.windF.type="lowpass",this.windF.frequency.value=400,this.windG=t.createGain(),this.windG.gain.value=0,this.windSrc.connect(this.windF),this.windF.connect(this.windG),this.windG.connect(this.bus),this.sqOsc=t.createOscillator(),this.sqOsc.type="sawtooth",this.sqOsc.frequency.value=820,this.sqLfo=t.createOscillator(),this.sqLfo.frequency.value=13;let e=t.createGain();e.gain.value=40,this.sqLfo.connect(e),e.connect(this.sqOsc.frequency),this.sqF=t.createBiquadFilter(),this.sqF.type="bandpass",this.sqF.frequency.value=1100,this.sqF.Q.value=4,this.sqG=t.createGain(),this.sqG.gain.value=0,this.sqOsc.connect(this.sqF),this.sqF.connect(this.sqG),this.sqG.connect(this.bus),this.sqOsc.start(),this.sqLfo.start(),this.rollSrc=this._noiseSrc(),this.rollF=t.createBiquadFilter(),this.rollF.type="bandpass",this.rollF.frequency.value=250,this.rollF.Q.value=.7,this.rollG=t.createGain(),this.rollG.gain.value=0,this.rollSrc.connect(this.rollF),this.rollF.connect(this.rollG),this.rollG.connect(this.bus),this.tbOsc=t.createOscillator(),this.tbOsc.type="sine",this.tbOsc.frequency.value=3e3,this.tbOsc2=t.createOscillator(),this.tbOsc2.type="sine",this.tbOsc2.frequency.value=4500,this.tbG=t.createGain(),this.tbG.gain.value=0,this.tbOsc.connect(this.tbG);let n=t.createGain();n.gain.value=.4,this.tbOsc2.connect(n),n.connect(this.tbG),this.tbNoise=this._noiseSrc(),this.tbNF=t.createBiquadFilter(),this.tbNF.type="bandpass",this.tbNF.frequency.value=5e3,this.tbNF.Q.value=6,this.tbNG=t.createGain(),this.tbNG.gain.value=0,this.tbNoise.connect(this.tbNF),this.tbNF.connect(this.tbNG),this.tbNG.connect(this.bus),this.tbG.connect(this.bus),this.tbOsc.start(),this.tbOsc2.start(),this.hornG=t.createGain(),this.hornG.gain.value=0,this.hornF=t.createBiquadFilter(),this.hornF.type="lowpass",this.hornF.frequency.value=2500,this.hornO=[t.createOscillator(),t.createOscillator()];for(let i of this.hornO)i.type="square",i.connect(this.hornF),i.start();this.hornF.connect(this.hornG),this.hornG.connect(this.bus)}setCar(t){if(this.spec=t,!this.ctx)return;let e=this.ctx;if(this.eng)for(let c of this.eng.nodes){try{c.stop&&c.stop()}catch(u){}try{c.disconnect()}catch(u){}}let n=t.engine,i=n.sound.kind,r=[],a=e.createGain();a.gain.value=0,a.connect(this.bus),r.push(a);let o={kind:i,nodes:r,out:a};if(i==="ev"){o.o1=e.createOscillator(),o.o1.type="sine",o.o2=e.createOscillator(),o.o2.type="triangle",o.o3=e.createOscillator(),o.o3.type="sine",o.g1=e.createGain(),o.g2=e.createGain(),o.g3=e.createGain(),o.g1.gain.value=.3,o.g2.gain.value=.12,o.g3.gain.value=.06,o.o1.connect(o.g1),o.o2.connect(o.g2),o.o3.connect(o.g3);for(let c of[o.g1,o.g2,o.g3])c.connect(a);for(let c of[o.o1,o.o2,o.o3])c.start(),r.push(c);r.push(o.g1,o.g2,o.g3)}else{let c=Nu[i]||Nu.v8flat,u=new Float32Array(c.h.length+1),f=new Float32Array(c.h.length+1);c.h.forEach((h,g)=>{f[g+1]=h});let d=e.createPeriodicWave(u,f);o.T=c,o.main=e.createOscillator(),o.main.setPeriodicWave(d),o.sub=e.createOscillator(),o.sub.type="sawtooth",o.half=e.createOscillator(),o.half.type="triangle",o.subG=e.createGain(),o.subG.gain.value=c.sub,o.halfG=e.createGain(),o.halfG.gain.value=c.half,o.mainG=e.createGain(),o.mainG.gain.value=.6,o.shaper=e.createWaveShaper(),o.shaper.curve=Lg(4),o.shaper.oversample="2x",o.pre=e.createGain(),o.pre.gain.value=.5,o.lp=e.createBiquadFilter(),o.lp.type="lowpass",o.lp.Q.value=c.q,o.peak=e.createBiquadFilter(),o.peak.type="peaking",o.peak.gain.value=5,o.peak.Q.value=1.2,o.main.connect(o.mainG),o.sub.connect(o.subG),o.half.connect(o.halfG);for(let h of[o.mainG,o.subG,o.halfG])h.connect(o.pre);o.pre.connect(o.shaper),o.shaper.connect(o.lp),o.lp.connect(o.peak),o.peak.connect(a),o.noise=this._noiseSrc(),o.nf=e.createBiquadFilter(),o.nf.type="bandpass",o.nf.Q.value=1.4,o.ng=e.createGain(),o.ng.gain.value=0,o.noise.connect(o.nf),o.nf.connect(o.ng),o.ng.connect(a),o.am=e.createGain(),o.am.gain.value=0,o.main.connect(o.am),o.am.connect(o.ng.gain);for(let h of[o.main,o.sub,o.half])h.start(),r.push(h);r.push(o.noise,o.mainG,o.subG,o.halfG,o.pre,o.shaper,o.lp,o.peak,o.nf,o.ng,o.am),i.startsWith("diesel")&&(o.jake=e.createOscillator(),o.jake.type="square",o.jakeF=e.createBiquadFilter(),o.jakeF.type="lowpass",o.jakeF.frequency.value=900,o.jakeG=e.createGain(),o.jakeG.gain.value=0,o.jake.connect(o.jakeF),o.jakeF.connect(o.jakeG),o.jakeG.connect(a),o.jake.start(),r.push(o.jake,o.jakeF,o.jakeG))}n.kind==="hybrid"&&(o.hy=e.createOscillator(),o.hy.type="sine",o.hyG=e.createGain(),o.hyG.gain.value=0,o.hy.connect(o.hyG),o.hyG.connect(a),o.hy.start(),r.push(o.hy,o.hyG)),this.eng=o;let l=!!t.truck;this.hornO[0].frequency.value=l?233:415,this.hornO[1].frequency.value=l?294:523}setVolume(t){this.volume=t,this.master&&this.master.gain.setTargetAtTime(this.muted?0:t,this.ctx.currentTime,.05)}setMuted(t){this.muted=t,this.setVolume(this.volume)}_burst({freq:t=1500,q:e=2,dur:n=.25,gain:i=.5,type:r="bandpass",attack:a=.004,sweep:o=0}){let l=this.ctx,c=l.currentTime,u=this.ctx.createBufferSource();u.buffer=this.noiseBuf;let f=l.createBiquadFilter();f.type=r,f.frequency.setValueAtTime(t,c),f.Q.value=e,o&&f.frequency.exponentialRampToValueAtTime(Math.max(60,t*o),c+n);let d=l.createGain();d.gain.setValueAtTime(0,c),d.gain.linearRampToValueAtTime(i,c+a),d.gain.exponentialRampToValueAtTime(.001,c+n),u.connect(f),f.connect(d),d.connect(this.bus),u.start(c,Math.random()),u.stop(c+n+.05)}_thump(t,e,n){let i=this.ctx,r=i.currentTime,a=i.createOscillator();a.type="sine",a.frequency.setValueAtTime(t,r),a.frequency.exponentialRampToValueAtTime(t*.4,r+e);let o=i.createGain();o.gain.setValueAtTime(n,r),o.gain.exponentialRampToValueAtTime(.001,r+e),a.connect(o),o.connect(this.bus),a.start(r),a.stop(r+e+.05)}event(t){if(!this.ctx||!this.spec)return;let e=this.spec.engine;switch(t.type){case"bov":e.turbos>0&&!e.kind.startsWith("diesel")?this._burst({freq:2600,q:1.5,dur:.35+t.amount*.25,gain:.25+t.amount*.35,sweep:.5}):e.turbos>0&&this._burst({freq:1800,q:1,dur:.5,gain:.3,sweep:.6});break;case"shift":if(e.kind==="ev")break;t.up?(this._thump(90,.12,.4),!e.kind.startsWith("diesel")&&Math.random()<.7&&this._burst({freq:700,q:.8,dur:.09,gain:.55,type:"lowpass"})):this._thump(70,.1,.25),e.kind.startsWith("diesel")&&this._burst({freq:1200,q:3,dur:.25,gain:.25,sweep:.8});break;case"blip":Math.random()<.8&&(this._burst({freq:500,q:.7,dur:.07,gain:.5,type:"lowpass"}),setTimeout(()=>this.ctx&&this._burst({freq:420,q:.7,dur:.06,gain:.4,type:"lowpass"}),70));break;case"crash":{let n=xs(t.v/15,.2,1.2);this._burst({freq:900,q:.5,dur:.6*n+.2,gain:.8*n,type:"lowpass",sweep:.3}),this._thump(70,.35,.9*n),this._burst({freq:4200,q:2,dur:.5,gain:.25*n,sweep:.7});break}case"scrape":this._burst({freq:2200,q:1.2,dur:.3,gain:xs(t.v/20,.1,.5),sweep:.8});break;case"land":this._thump(60,.25,xs(t.v/8,.2,.9));break;default:break}}horn(t){this.ctx&&this.hornG.gain.setTargetAtTime(t?.16:0,this.ctx.currentTime,.015)}update(t,e,n){if(!this.ctx||!this.eng||!this.spec)return;let i=this.ctx,r=i.currentTime,a=.03,o=this.spec.engine,l=this.eng,c=e.throttle||0,u=Math.abs(e.u);if(this.t+=t,l.kind==="ev"){let p=60+Math.max(0,e.rpm)*.11;l.o1.frequency.setTargetAtTime(p,r,a),l.o2.frequency.setTargetAtTime(p*1.5,r,a),l.o3.frequency.setTargetAtTime(p*3.02,r,a);let m=.04+Math.min(.5,u/60)*(.35+.65*Math.max(c,e.brake*.5));l.out.gain.setTargetAtTime(m,r,.05)}else{let y=o.cylinders||8,p=e.rpm/60*y/2,m=e.rpm/60,x=l.T;l.main.frequency.setTargetAtTime(p,r,a),l.sub.frequency.setTargetAtTime(m,r,a),l.half.frequency.setTargetAtTime(p*.5,r,a);let M=e.rpm/o.redline,v=xs(c*.85+(e.boost||0)*.15,0,1),T=(500+p*(2.2+3.5*v))*x.cut;l.lp.frequency.setTargetAtTime(Math.min(16e3,T),r,a),l.peak.frequency.setTargetAtTime(Math.min(12e3,p*2),r,a),l.pre.gain.setTargetAtTime(.35+v*.9,r,a),l.nf.frequency.setTargetAtTime(Math.min(9e3,300+p*2.5),r,a),l.ng.gain.setTargetAtTime(x.rasp*(.04+v*.25)*(.4+M),r,a),l.am.gain.setTargetAtTime(x.rasp*.15*v,r,a);let w=(.16+.22*M)*(.45+.55*v);c<.05&&(w*=.7),e.limiterHit&&(this.limPhase+=t*22,w*=Math.sin(this.limPhase*Math.PI*2)>0?1:.25),e.shiftT>0&&(w*=.55),l.out.gain.setTargetAtTime(w,r,.015),l.jake&&(l.jake.frequency.setTargetAtTime(p,r,a),l.jakeG.gain.setTargetAtTime(e.engineBrake?.12*M+.05:0,r,.04))}if(l.hy&&(l.hy.frequency.setTargetAtTime(200+u*32,r,a),l.hyG.gain.setTargetAtTime(Math.min(.08,u/400)*(.3+c),r,.05)),o.turbos>0){let y=e.boost||0,p=o.kind.startsWith("diesel")?1400:2600;this.tbOsc.frequency.setTargetAtTime(p+y*5200+e.rpm*.12,r,.05),this.tbOsc2.frequency.setTargetAtTime((p+y*5200)*1.53,r,.05),this.tbG.gain.setTargetAtTime(y*y*.035*(.4+c),r,.05),this.tbNF.frequency.setTargetAtTime(3e3+y*6e3,r,.05),this.tbNG.gain.setTargetAtTime(y*.12*c,r,.05)}else this.tbG.gain.setTargetAtTime(0,r,.05),this.tbNG.gain.setTargetAtTime(0,r,.05);let f=Math.max(e.slipF-.85,e.slipR-.85,0)*Math.min(1,u/6)+(e.spin||0)*1.2+(e.absActive?.25:0),d=e.surface==="road";this.sqG.gain.setTargetAtTime(d&&!e.airborne?xs(f*.16,0,.2):0,r,.04),this.sqOsc.frequency.setTargetAtTime(700+xs(f,0,2)*200,r,.05);let h=e.surface==="gravel"?3:e.surface==="grass"?2.2:1;this.rollG.gain.setTargetAtTime(e.airborne?0:Math.min(.25,u/120)*.35*h,r,.05),this.rollF.frequency.setTargetAtTime(150+u*6*(h>1?1.6:1),r,.05),this.windG.gain.setTargetAtTime(Math.min(.45,(u/90)**2*.3),r,.1),this.windF.frequency.setTargetAtTime(250+u*18,r,.1);let g=n&&n.tunnel;this.wet.gain.setTargetAtTime(g?.55:.03,r,.25)}suspend(){this.ctx&&this.ctx.state==="running"&&this.ctx.suspend()}resume(){this.ctx&&this.ctx.state==="suspended"&&this.ctx.resume()}};var Dg={KeyC:"camera",KeyT:"traffic",KeyM:"map",KeyL:"lights",KeyR:"reset",Escape:"menu",KeyP:"menu",KeyF:"fullscreen",KeyG:"gearbox",KeyK:"mute",KeyJ:"tc",KeyU:"units",KeyO:"hud",KeyN:"timeFast",KeyB:"look",Digit1:"cam1",Digit2:"cam2",Digit3:"cam3",Digit4:"cam4",Digit5:"cam5"},wo=class{constructor(){this.keys=new Set,this.handlers={},this.state={throttle:0,brake:0,steer:0,analog:!1,handbrake:!1,shiftUp:!1,shiftDown:!1,horn:!1,lookBack:!1},this.enabled=!0,this._shiftUpQ=!1,this._shiftDownQ=!1,this.padPrev=[],this.padIndex=-1,this.mouse={dx:0,dy:0,down:!1,wheel:0},window.addEventListener("keydown",t=>this._down(t)),window.addEventListener("keyup",t=>this.keys.delete(t.code)),window.addEventListener("blur",()=>this.keys.clear()),window.addEventListener("gamepadconnected",t=>{this.padIndex=t.gamepad.index,this._emit("gamepad",t.gamepad.id)}),window.addEventListener("gamepaddisconnected",()=>{this.padIndex=-1})}attachCanvas(t){t.addEventListener("pointerdown",e=>{this.mouse.down=!0,this.mouse.lastMove=performance.now(),t.setPointerCapture(e.pointerId)}),t.addEventListener("pointerup",()=>{this.mouse.down=!1,this.mouse.lastMove=performance.now()}),t.addEventListener("pointermove",e=>{this.mouse.down&&(this.mouse.dx+=e.movementX,this.mouse.dy+=e.movementY,this.mouse.lastMove=performance.now())}),t.addEventListener("wheel",e=>{this.mouse.wheel+=Math.sign(e.deltaY),e.preventDefault()},{passive:!1})}on(t,e){(this.handlers[t]||(this.handlers[t]=[])).push(e)}_emit(t,e){for(let n of this.handlers[t]||[])n(e)}_down(t){let e=t.target&&t.target.tagName;if(e==="INPUT"||e==="TEXTAREA"||e==="SELECT"){t.code==="Escape"&&t.target.blur();return}if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Space"].includes(t.code)&&t.preventDefault(),t.repeat)return;this.keys.add(t.code),(t.code==="KeyE"||t.code==="ShiftLeft"||t.code==="ShiftRight"||t.code==="PageUp")&&(this._shiftUpQ=!0),(t.code==="KeyQ"||t.code==="ControlLeft"||t.code==="ControlRight"||t.code==="PageDown")&&(this._shiftDownQ=!0);let n=Dg[t.code];n&&(n==="menu"||this.enabled)&&this._emit(n)}poll(t){let e=this.keys,n=this.state;if(!this.enabled)return n.throttle=0,n.brake=0,n.steer=0,n.handbrake=!1,n.shiftUp=!1,n.shiftDown=!1,n.horn=!1,this._shiftUpQ=this._shiftDownQ=!1,n;let i=e.has("KeyW")||e.has("ArrowUp"),r=e.has("KeyS")||e.has("ArrowDown"),a=e.has("KeyA")||e.has("ArrowLeft"),o=e.has("KeyD")||e.has("ArrowRight"),l=i?1:0,c=r?1:0;n.throttle+=Math.max(-t*8,Math.min(t*5,l-n.throttle)),n.brake+=Math.max(-t*10,Math.min(t*7,c-n.brake)),n.steer=(o?1:0)-(a?1:0),n.analog=!1,n.handbrake=e.has("Space"),n.horn=e.has("KeyH"),n.lookBack=e.has("KeyB"),n.shiftUp=this._shiftUpQ,n.shiftDown=this._shiftDownQ,this._shiftUpQ=!1,this._shiftDownQ=!1;let u=navigator.getGamepads?navigator.getGamepads():[],f=this.padIndex>=0?u[this.padIndex]:[...u].find(Boolean);if(f&&f.connected){let d=T=>f.buttons[T]?f.buttons[T].value:0,h=T=>f.buttons[T]&&f.buttons[T].pressed,g=T=>h(T)&&!this.padPrev[T],y=f.axes[0]||0,p=.08;y=Math.abs(y)<p?0:(y-Math.sign(y)*p)/(1-p);let m=d(7),x=d(6);(Math.abs(y)>.001||m>.02||x>.02)&&(n.steer=Math.sign(y)*Math.pow(Math.abs(y),1.5),n.analog=!0,n.throttle=Math.max(n.throttle*(i?1:0),m),n.brake=Math.max(n.brake*(r?1:0),x)),h(0)&&(n.handbrake=!0),g(5)&&(n.shiftUp=!0),g(4)&&(n.shiftDown=!0),(h(10)||h(11))&&(n.horn=n.horn||h(10)),g(3)&&this._emit("camera"),g(1)&&this._emit("reset"),g(9)&&this._emit("menu"),g(8)&&this._emit("map"),g(12)&&this._emit("lights"),g(13)&&this._emit("traffic"),h(2)&&(n.lookBack=!0);let M=f.axes[2]||0,v=f.axes[3]||0;(Math.abs(M)>.15||Math.abs(v)>.15)&&(this.mouse.dx+=M*t*400,this.mouse.dy+=v*t*200,this.mouse.lastMove=performance.now()),this.padPrev=f.buttons.map(T=>T.pressed)}return n}takeMouse(){let t={dx:this.mouse.dx,dy:this.mouse.dy,wheel:this.mouse.wheel,down:this.mouse.down,idle:performance.now()-(this.mouse.lastMove||0)};return this.mouse.dx=0,this.mouse.dy=0,this.mouse.wheel=0,t}};var Bi=[{id:"chase",name:"Verfolger"},{id:"far",name:"Verfolger weit"},{id:"hood",name:"Motorhaube"},{id:"bumper",name:"Sto\xDFstange"},{id:"cinema",name:"Kino"}],Fu=(s,t,e)=>{let n=t-s;for(;n>Math.PI;)n-=2*Math.PI;for(;n<-Math.PI;)n+=2*Math.PI;return s+n*e},To=class{constructor(t){this.cam=t,this.mode=0,this.yaw=0,this.pitchOff=0,this.yawOff=0,this.zoom=1,this.baseFov=62,this.pos=new U,this.look=new U,this.cine=null,this.shake=0,this._v=new U,this.first=!0}next(){return this.mode=(this.mode+1)%Bi.length,this.first=!0,this.cine=null,Bi[this.mode]}set(t){return this.mode=t%Bi.length,this.first=!0,this.cine=null,Bi[this.mode]}get name(){return Bi[this.mode].name}snap(){this.first=!0}update(t,e,n,i,r,a,o){let l=Bi[this.mode].id,c=e.spec,u=!!c.truck,f=e.x-r.x,d=e.z-r.z,h=e.y,g=Math.cos(e.theta),y=-Math.sin(e.theta),p=e.speed;a&&(this.yawOff-=a.dx*.005,this.pitchOff=Math.max(-.4,Math.min(.9,this.pitchOff+a.dy*.004)),a.wheel&&(this.zoom=Math.max(.6,Math.min(2.5,this.zoom*(1+a.wheel*.1)))),!a.down&&a.idle>1500&&(this.yawOff*=Math.exp(-t*2.5),this.pitchOff*=Math.exp(-t*2.5)));let m=this.cam,x=this.baseFov,M=c.dims.H,v=c.dims.L;if(l==="chase"||l==="far"){let w=e.theta;if(p>3&&e.u>0){let O=Math.atan2(-e.vz,e.vx);w=Fu(e.theta,O,.35)}e.u<-1&&(w=e.theta),this.first&&(this.yaw=w),this.yaw=Fu(this.yaw,w,1-Math.exp(-t*(u?2.2:4.5)));let _=o?Math.PI:0,S=this.yaw+this.yawOff+_,C=l==="far",R,I;u?(R=C?34:17,I=C?13:7.2):(R=(C?9.5:5.6)+v*.35,I=(C?3.6:1.85)+M*.35),R*=this.zoom,I*=Math.sqrt(this.zoom),I+=Math.sin(this.pitchOff)*R*.8;let D=f-Math.cos(S)*R,B=d+Math.sin(S)*R,P=h+I,k=i.groundAt(D+r.x,B+r.z,h+2,this._g||(this._g={}));k.known&&(e.onRoad&&e.onRoad.brunnel==="tunnel"?P=Math.min(P,h+(u?4.2:3.2)):P=Math.max(P,k.h+.8));let q=this.first?1:1-Math.exp(-t*12);this.pos.lerp(this._v.set(D,P,B),q),this.first&&this.pos.set(D,P,B),this.look.set(f+Math.cos(S)*(u?8:3),h+(u?3:M*.75),d-Math.sin(S)*(u?8:3)),m.position.copy(this.pos),m.lookAt(this.look),x=this.baseFov+Math.min(16,p*.13)}else if(l==="hood"||l==="bumper"){let w=n.group,_=n.zF,S=l==="hood"?new U(0,u?2.9:M*.92,u?_+1.6:_*.35):new U(0,u?1.3:.42,_-.1);w.updateMatrixWorld();let C=S.applyMatrix4(w.matrixWorld);m.position.copy(C);let R=e.theta+this.yawOff+(o?Math.PI:0),I=new U(Math.cos(R),Math.sin(-e.pitch*.8+this.pitchOff*-.5),-Math.sin(R));m.lookAt(C.x+I.x*10,C.y+I.y*10,C.z+I.z*10),m.rotateZ(-e.roll*.6+e.dynRoll*.5),x=this.baseFov+6+Math.min(18,p*.15),this.first=!1}else{if(!this.cine||Math.hypot(this.cine.x-f,this.cine.z-d)>140+p*1.2||this.first){let _=60+p*2.2,S=(Math.random()<.5?-1:1)*(6+Math.random()*8),C=f+g*_-y*S,R=d+y*_+g*S,I=i.groundAt(C+r.x,R+r.z,h+5,{});this.cine={x:C,z:R,y:(I.known?I.h:h)+1.6+Math.random()*3}}m.position.set(this.cine.x,this.cine.y,this.cine.z),m.lookAt(f,h+.8,d);let w=Math.hypot(this.cine.x-f,this.cine.z-d);x=Math.max(14,Math.min(60,2*Math.atan(9/Math.max(1,w))*180/Math.PI*1.4))}this.shake=Math.max(this.shake*Math.exp(-t*6),e.crash*.02);let T=this.shake+(p>60?(p-60)*12e-5:0);T>0&&(m.position.x+=(Math.random()-.5)*T,m.position.y+=(Math.random()-.5)*T),Math.abs(m.fov-x)>.05&&(m.fov+=(x-m.fov)*Math.min(1,t*4),m.updateProjectionMatrix()),this.first=!1}};var Ao=["Montag","Dienstag","Mittwoch","Donnerstag","Freitag","Samstag","Sonntag"],ve=(s,t,e,n)=>{let i=document.createElement(s);return t&&(i.className=t),n!==void 0&&(i.innerHTML=n),e&&e.appendChild(i),i},Ng={motorway:"#f0a23a",trunk:"#f4c04e",primary:"#f7e27a",secondary:"#e8e8e8",tertiary:"#cfcfcf",minor:"#9a9a9a",service:"#7a7a7a",track:"#8a7458",raceway:"#e24c4c"},Eo=class{constructor(t){this.root=t,this.units="kmh",this.visible=!0,this.loc=ve("div","hud-loc",t),this.locShield=ve("span","shield",this.loc),this.locRoad=ve("span","road",this.loc),this.locPlace=ve("div","place",this.loc),this.locCoord=ve("div","coord",this.loc),this.clock=ve("div","hud-clock",t),this.clockTime=ve("div","time",this.clock),this.clockDay=ve("div","day",this.clock),this.clockTraffic=ve("div","traffic",this.clock),this.clockFps=ve("div","fps",this.clock),this.inst=ve("div","hud-inst",t),this.tacho=ve("canvas","tacho",this.inst),this.tacho.width=560,this.tacho.height=560,this.tctx=this.tacho.getContext("2d"),this.lamps=ve("div","lamps",this.inst),this.lampEls={};for(let[e,n]of[["tc","TC"],["esc","ESP"],["abs","ABS"],["lights","\u25D0"],["mode","A"],["limit","LIM"]])this.lampEls[e]=ve("span","lamp lamp-"+e,this.lamps,n);this.carName=ve("div","carname",this.inst),this.mini=ve("canvas","hud-mini",t),this.mini.width=440,this.mini.height=440,this.mctx=this.mini.getContext("2d"),this.load=ve("div","hud-load",t),this.loadText=ve("div","txt",this.load),this.loadBar=ve("div","bar",this.load),this.loadFill=ve("div","fill",this.loadBar),this.toasts=ve("div","hud-toasts",t),this.hint=ve("div","hud-hint",t,"Esc: Men\xFC \xB7 M: Karte/Teleport \xB7 T: Verkehr an/aus \xB7 C: Kamera \xB7 R: Zur\xFCck auf die Stra\xDFe"),setTimeout(()=>this.hint.classList.add("fade"),12e3),this.frame=0,this.lastSpec=null}setVisible(t){this.visible=t,this.root.style.display=t?"":"none"}toast(t,e=2600){let n=ve("div","toast",this.toasts,t);for(setTimeout(()=>n.classList.add("out"),e),setTimeout(()=>n.remove(),e+600);this.toasts.children.length>4;)this.toasts.firstChild.remove()}setLoading(t,e,n){this.load.style.display=t?"":"none",t&&(this.loadText.textContent=e,this.loadFill.style.width=Math.round(Math.max(0,Math.min(1,n))*100)+"%")}update(t,e){if(this.frame++,!this.visible)return;let n=t.spec;if(n!==this.lastSpec&&(this.lastSpec=n,this.carName.textContent=n.maker+" "+n.name),this._drawTacho(t,e),this.frame%2===0&&this._drawMini(t,e),this.frame%10===0){let i=this.lampEls;i.tc.classList.toggle("on",t.tcActive),i.tc.classList.toggle("off",!e.opts.tc),i.esc.classList.toggle("on",t.escActive),i.esc.classList.toggle("off",!e.opts.esc),i.abs.classList.toggle("on",t.absActive),i.lights.classList.toggle("on",e.lights),i.mode.textContent=e.opts.autoGear?"AUTO":"MAN",i.limit.classList.toggle("on",t.limiterHit)}if(this.frame%15===0){let i=e.road;if(i&&(i.ref||i.name)){let o=i.ref?i.ref.split(";")[0]:"";this.locShield.textContent=o,this.locShield.style.display=o?"":"none",this.locShield.className="shield "+(i.cls==="motorway"?"mw":i.cls==="trunk"||i.cls==="primary"?"pr":"sc"),/^E ?\d/.test(o)&&(this.locShield.className="shield eu"),this.locRoad.textContent=i.name||""}else this.locShield.style.display="none",this.locRoad.textContent=e.surfaceText||"";this.locPlace.textContent=e.place||"",this.locCoord.textContent=`${e.lat.toFixed(5)}\xB0, ${e.lon.toFixed(5)}\xB0 \xB7 ${Math.round(t.y)} m \xFC. NN`;let r=Math.floor(e.hour),a=Math.floor((e.hour-r)*60);this.clockTime.textContent=`${String(r).padStart(2,"0")}:${String(a).padStart(2,"0")}`+(e.timeScale!==1?`  \xD7${e.timeScale}`:""),this.clockDay.textContent=Ao[e.weekday]+", "+e.dateText,this.clockTraffic.textContent=e.trafficOn?`Verkehr: ${e.trafficCount} Fahrzeuge`:"Verkehr: aus",this.clockTraffic.classList.toggle("off",!e.trafficOn),this.clockFps.textContent=`${e.fps} FPS`}}_drawTacho(t,e){let n=this.tctx,i=560,r=i/2,a=i/2,o=t.spec.engine;n.clearRect(0,0,i,i);let l=o.kind==="ev",c=Math.ceil(o.limiter*1.04/1e3)*1e3,u=Math.PI*.75,f=Math.PI*2.25,d=w=>u+(f-u)*Math.min(1,w/c);n.beginPath(),n.arc(r,a,262,0,Math.PI*2),n.fillStyle="rgba(8,10,14,0.72)",n.fill(),n.lineWidth=3,n.strokeStyle="rgba(255,255,255,0.12)",n.stroke(),n.lineWidth=16,n.lineCap="butt",n.beginPath(),n.arc(r,a,228,u,f),n.strokeStyle="rgba(255,255,255,0.1)",n.stroke(),l||(n.beginPath(),n.arc(r,a,228,d(o.redline),f),n.strokeStyle="rgba(230,40,40,0.75)",n.stroke());let h=Math.max(0,t.rpm),g=h/o.redline,y=g>.92?"#ff3b30":g>.8?"#ffb020":"#36c5ff";n.beginPath(),n.arc(r,a,228,u,d(h)),n.strokeStyle=y,n.stroke();let p=c>12e3?2e3:c>3e3?1e3:250;n.fillStyle="#e8edf2",n.font='600 26px "Rajdhani", "Segoe UI", sans-serif',n.textAlign="center",n.textBaseline="middle";for(let w=0;w<=c;w+=p){let _=d(w);n.beginPath(),n.moveTo(r+Math.cos(_)*205,a+Math.sin(_)*205),n.lineTo(r+Math.cos(_)*240,a+Math.sin(_)*240),n.lineWidth=3,n.strokeStyle=w>=o.redline&&!l?"#ff4a3d":"#cfd6dd",n.stroke();let S=p>=1e3?String(w/1e3):(w/1e3).toFixed(w%1e3===0?0:2);n.fillText(S,r+Math.cos(_)*180,a+Math.sin(_)*180)}let m=d(h);n.beginPath(),n.moveTo(r+Math.cos(m)*30,a+Math.sin(m)*30),n.lineTo(r+Math.cos(m)*236,a+Math.sin(m)*236),n.lineWidth=5,n.strokeStyle="#ff4a3d",n.stroke();let x=Math.abs(t.u)*3.6,M=this.units==="mph"?x/1.609344:x;n.fillStyle="#ffffff",n.font='700 112px "Rajdhani", "Segoe UI", sans-serif',n.fillText(String(Math.round(M)),r,a-6),n.font='600 26px "Rajdhani", "Segoe UI", sans-serif',n.fillStyle="#9aa7b4",n.fillText(this.units==="mph"?"mph":"km/h",r,a+56),n.fillText("\xD7 1000 U/min",r,a+222);let v=t.shiftT>0?t.nextGear:t.gear,T=v===-1?"R":v===0?"N":String(v);if(n.font='700 64px "Rajdhani", "Segoe UI", sans-serif',n.fillStyle=t.limiterHit?"#ff3b30":"#ffd23f",n.fillText(l?v===-1?"R":"D":T,r,a+118),o.turbos>0){let w=(t.boost||0)*o.maxBoost,_=150,S=r-_/2,C=a+160;n.fillStyle="rgba(255,255,255,0.12)",n.fillRect(S,C,_,10),n.fillStyle="#36c5ff",n.fillRect(S,C,_*Math.min(1,t.boost||0),10),n.font='600 22px "Rajdhani", "Segoe UI", sans-serif',n.fillStyle="#b8c4cf",n.fillText(`Ladedruck ${w.toFixed(2)} bar`,r,C+30)}else if(l){let w=Math.max(0,t.throttle)*Math.min(o.powerKW,o.peakTorque*h*2*Math.PI/60/1e3);n.font='600 22px "Rajdhani", "Segoe UI", sans-serif',n.fillStyle="#b8c4cf",n.fillText(`${Math.round(w)} kW`,r,a+172)}}_drawMini(t,e){let n=this.mctx,i=440,r=i/2,a=e.world,o=e.traffic;n.save(),n.clearRect(0,0,i,i),n.beginPath(),n.arc(r,r,r-4,0,Math.PI*2),n.closePath(),n.fillStyle="rgba(14,18,24,0.78)",n.fill(),n.clip();let l=420+Math.min(500,t.speed*6),c=(r-6)/l,u=t.theta-Math.PI/2,f=Math.cos(u),d=Math.sin(u),h=(x,M)=>{let v=(x-t.x)*c,T=(M-t.z)*c;return[r+v*f-T*d,r+v*d+T*f]};n.lineCap="round",n.lineJoin="round";let g=["minor","service","track","tertiary","secondary","primary","trunk","motorway","raceway"],y=new Map(g.map(x=>[x,[]]));for(let x of a.tiles.values())if(!(x.state!=="ready"||!x.edges)&&!(x.ox>t.x+l||x.ox+x.size<t.x-l||x.oz>t.z+l||x.oz+x.size<t.z-l))for(let M of x.edges){let v=y.get(M.cls);v&&v.push(M)}for(let x of g){let M=y.get(x);if(M.length){n.strokeStyle=Ng[x]||"#888",n.lineWidth=Math.max(2,(x==="motorway"?9:x==="trunk"||x==="primary"?7:x==="secondary"||x==="tertiary"?5:3)*Math.min(1.4,c*2.2)),n.beginPath();for(let v of M){let T=v.pts,w=T[Math.floor(v.n/2)*3],_=T[Math.floor(v.n/2)*3+2];if(Math.abs(w-t.x)>l+v.len&&Math.abs(_-t.z)>l+v.len)continue;let S=v.n>40?2:1,[C,R]=h(T[0],T[2]);n.moveTo(C,R);for(let B=S;B<v.n;B+=S){let[P,k]=h(T[B*3],T[B*3+2]);n.lineTo(P,k)}let[I,D]=h(T[(v.n-1)*3],T[(v.n-1)*3+2]);n.lineTo(I,D)}n.stroke()}}if(o&&o.enabled){n.fillStyle="rgba(255,255,255,0.85)";for(let x of o.vehicles){let[M,v]=h(x.x,x.z);M<0||v<0||M>i||v>i||n.fillRect(M-2.5,v-2.5,5,5)}}n.translate(r,r),n.beginPath(),n.moveTo(0,-16),n.lineTo(11,12),n.lineTo(0,6),n.lineTo(-11,12),n.closePath(),n.fillStyle="#ff3b30",n.fill(),n.lineWidth=3,n.strokeStyle="#fff",n.stroke(),n.restore(),n.beginPath(),n.arc(r,r,r-4,0,Math.PI*2),n.lineWidth=4,n.strokeStyle="rgba(255,255,255,0.25)",n.stroke();let p=r+Math.sin(u)*(r-24),m=r-Math.cos(u)*(r-24);n.fillStyle="#ff5a4f",n.font='700 26px "Rajdhani", "Segoe UI", sans-serif',n.textAlign="center",n.textBaseline="middle",n.fillText("N",p,m)}};var _s=[{id:"elbtunnel",name:"Hamburg \u2013 Elbtunnel (A7 Richtung S\xFCden)",desc:"Kurz vor dem Neuen Elbtunnel. Von hier aus die A7 \xFCber Hannover, Kassel, W\xFCrzburg, Ulm bis F\xFCssen \u2013 und weiter \xFCber den Fernpass und Brenner nach Italien.",lat:53.5652,lon:9.9088,heading:180,road:"motorway",region:"DE"},{id:"brenner",name:"Brennerpass (A13/A22)",desc:"Grenze \xD6sterreich\u2013Italien auf 1370 m. Richtung S\xFCden geht es auf der Brennerautobahn bergab nach Sterzing und Bozen.",lat:47.0045,lon:11.506,heading:180,road:"motorway",region:"AT/IT"},{id:"kassel",name:"Kasseler Berge (A7)",desc:"H\xFCgelige Autobahn mit langen Steigungen \u2013 viele Lkw unter der Woche.",lat:51.27,lon:9.507,heading:180,road:"motorway",region:"DE"},{id:"nordschleife",name:"N\xFCrburgring Nordschleife",desc:"Start am N\xFCrburgring. Die Nordschleife ist in den Kartendaten als Rennstrecke eingetragen.",lat:50.3356,lon:6.9475,heading:0,road:"raceway",region:"DE"},{id:"monaco",name:"Monaco \u2013 Casino",desc:"Enge Stra\xDFen des Grand-Prix-Kurses, Tunnel unter dem Fairmont-Hotel.",lat:43.7394,lon:7.4277,heading:90,road:"any",region:"MC"},{id:"stelvio",name:"Stilfser Joch (SS38)",desc:"48 Kehren auf 2757 m \u2013 eine der ber\xFChmtesten Passstra\xDFen der Welt.",lat:46.5287,lon:10.4531,heading:90,road:"any",region:"IT"},{id:"transfagarasan",name:"Transf\u0103g\u0103r\u0103\u0219an (Rum\xE4nien)",desc:"Spektakul\xE4re Gebirgsstra\xDFe durch die Karpaten.",lat:45.6033,lon:24.6168,heading:0,road:"any",region:"RO"},{id:"berlin",name:"Berlin \u2013 Brandenburger Tor",desc:"Dichter Stadtverkehr, Stra\xDFe des 17. Juni bis zur Siegess\xE4ule.",lat:52.5163,lon:13.3777,heading:270,road:"primary",region:"DE"},{id:"paris",name:"Paris \u2013 Arc de Triomphe",desc:"Der ber\xFCchtigte Kreisverkehr am \xC9toile mit zw\xF6lf Zufahrten.",lat:48.8738,lon:2.295,heading:90,road:"primary",region:"FR"},{id:"london",name:"London \u2013 Westminster",desc:"Linksverkehr! Parliament Square und Westminster Bridge.",lat:51.5007,lon:-.1246,heading:90,road:"primary",region:"UK"},{id:"nyc",name:"New York \u2013 Times Square",desc:"Manhattan-Raster zwischen Wolkenkratzern.",lat:40.758,lon:-73.9855,heading:30,road:"primary",region:"US"},{id:"vegas",name:"Las Vegas Strip",desc:"Nachts am sch\xF6nsten: Las Vegas Boulevard zwischen den Casinos.",lat:36.1147,lon:-115.1728,heading:0,road:"primary",region:"US"},{id:"bigsur",name:"Big Sur \u2013 Highway 1",desc:"Kalifornische K\xFCstenstra\xDFe mit der Bixby Creek Bridge.",lat:36.3717,lon:-121.9017,heading:180,road:"any",region:"US"},{id:"tokyo",name:"Tokio \u2013 Shibuya",desc:"Linksverkehr in der Megacity, Shuto-Expressway in der N\xE4he.",lat:35.6595,lon:139.7005,heading:0,road:"primary",region:"JP"},{id:"dubai",name:"Dubai \u2013 Sheikh Zayed Road",desc:"Zw\xF6lfspurige Stadtautobahn vor dem Burj Khalifa.",lat:25.2,lon:55.27,heading:45,road:"motorway",region:"AE"},{id:"outback",name:"Outback \u2013 Stuart Highway (Alice Springs)",desc:"Road-Train-Land: schnurgerade durch das rote Zentrum Australiens. Tipp: Kenworth Road Train w\xE4hlen.",lat:-23.8,lon:133.88,heading:180,road:"trunk",region:"AU",car:"roadtrain"},{id:"cooberpedy",name:"Outback \u2013 Coober Pedy",desc:"Opal-Stadt mitten in der W\xFCste am Stuart Highway.",lat:-29.01,lon:134.75,heading:180,road:"trunk",region:"AU",car:"roadtrain"}];var pt=(s,t,e,n)=>{let i=document.createElement(s);return t&&(i.className=t),n!==void 0&&(i.innerHTML=n),e&&e.appendChild(i),i},Oe=s=>String(s).replace(/[&<>"']/g,t=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[t]),jt=(s,t=0)=>Number(s).toLocaleString("de-DE",{minimumFractionDigits:t,maximumFractionDigits:t}),Fg={AWD:"Allrad",RWD:"Hinterrad",FWD:"Vorderrad"},Ug={ice:"Verbrenner",hybrid:"Hybrid",ev:"Elektro",diesel:"Diesel"},Uu=[["car","Fahrzeug"],["place","Ort"],["time","Zeit & Verkehr"],["settings","Einstellungen"],["keys","Steuerung"]],Ro=class{constructor(t,e){this.root=t,this.app=e,this.isOpen=!1,this.selCar=e.carId,t.innerHTML="";let n=pt("div","menu-head",t);pt("div","logo",n,"<b>WELT</b>FAHRT<small>Hypercars auf der echten Erde</small>"),this.tabBar=pt("nav","tabs",n),this.tabBtns={};for(let[i,r]of Uu){let a=pt("button","tab",this.tabBar,r);a.onclick=()=>this.show(i),this.tabBtns[i]=a}this.driveBtn=pt("button","drive",n,"Losfahren \u25B6"),this.driveBtn.onclick=()=>this.app.closeMenu(),this.body=pt("div","menu-body",t),this.panes={};for(let[i]of Uu)this.panes[i]=pt("div","pane pane-"+i,this.body);this._buildCar(),this._buildPlace(),this._buildTime(),this._buildSettings(),this._buildKeys(),this.footer=pt("div","menu-foot",t,'Kartendaten \xA9 <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap-Mitwirkende</a> \xB7 Kacheln: <a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> / OpenMapTiles \xB7 H\xF6hen: AWS Terrain Tiles (SRTM, GMTED u. a.) \xB7 Suche: Photon / Nominatim'),this.show("car")}show(t){this.tab=t;for(let e in this.panes)this.panes[e].style.display=e===t?"":"none",this.tabBtns[e].classList.toggle("active",e===t);t==="time"&&this._refreshTime(),t==="place"&&this._refreshPlace(),t==="car"&&this._renderCarDetail(this.selCar)}open(t){this.isOpen=!0,this.root.style.display="",this.driveBtn.textContent=this.app.started?"Weiterfahren \u25B6":"Losfahren \u25B6",this.show(t||this.tab||"car")}close(){this.isOpen=!1,this.root.style.display="none",this.mapModal&&(this.mapModal.style.display="none")}_buildCar(){let t=this.panes.car,e=pt("div","car-list",t);this.carDetail=pt("div","car-detail",t),this.carCards={};let n=[["Hypercars",i=>!i.truck],["Lkw",i=>!!i.truck]];for(let[i,r]of n){pt("div","group-title",e,i);for(let a of Ui.filter(r)){let o=pt("button","car-card",e);o.innerHTML=`<span class="swatch" style="background:${a.look.color}"></span><span class="mk">${Oe(a.maker)}</span><span class="nm">${Oe(a.name)}</span><span class="kv">${jt(a.ps)} PS \xB7 ${jt(a.vmax)} km/h</span>`,o.onclick=()=>{this.selCar=a.id,this._renderCarDetail(a.id)},o.ondblclick=()=>{this._chooseCar(a.id)},this.carCards[a.id]=o}}}_chooseCar(t){this.app.selectCar(t),this._renderCarDetail(t)}_renderCarDetail(t){let e=Ui.find(u=>u.id===t)||Ui[0];for(let u in this.carCards)this.carCards[u].classList.toggle("sel",u===t),this.carCards[u].classList.toggle("cur",u===this.app.carId);let n=e.engine,i=e.trans,r=n.torqueFrom===n.torqueTo?`${jt(n.torqueFrom)}`:`${jt(n.torqueFrom)}\u2013${jt(n.torqueTo)}`,a=e.mass/e.ps,o=[["Motor",[["Antriebsart",Ug[n.kind]],["Bauart",n.layout],n.displacement?["Hubraum",`${jt(n.displacement)} cm\xB3`]:null,n.cylinders?["Zylinder",jt(n.cylinders)]:null,["Aufladung",n.aspiration+(n.turbos>0?` (${n.turbos} Lader)`:"")],n.maxBoost?["max. Ladedruck",`${jt(n.maxBoost,1)} bar`]:null,["Leistung",`${jt(n.powerKW)} kW / ${jt(e.ps)} PS bei ${jt(n.powerRpm)} U/min`],["max. Drehmoment",`${jt(n.peakTorque)} Nm bei ${r} U/min`],n.kind!=="ev"?["Leerlauf",`${jt(n.idle)} U/min`]:null,["Nenndrehzahl / Begrenzer",`${jt(n.redline)} / ${jt(n.limiter)} U/min`],n.electric?["Elektrisch",n.electric]:null,n.battery?["Batterie",n.battery]:null,n.fuel?["Kraftstoff",n.fuel]:null]],["Kraft\xFCbertragung",[["Getriebe",i.label],["G\xE4nge",jt(i.gears)],["\xDCbersetzungen",i.ratios.map(u=>jt(u,2)).join(" \xB7 ")+` \xB7 Achse ${jt(i.final,2)}`],["Antrieb",Fg[e.drive]||e.drive]]],["Fahrwerk & Karosserie",[["Gewicht",`${jt(e.mass)} kg`],["Leistungsgewicht",`${jt(a,2)} kg/PS`],["Gewichtsverteilung v/h",`${Math.round(e.wf*100)} / ${Math.round(100-e.wf*100)} %`],["L \xD7 B \xD7 H",`${jt(e.dims.L,3)} \xD7 ${jt(e.dims.W,3)} \xD7 ${jt(e.dims.H,3)} m`],["Radstand",`${jt(e.wheelbase,3)} m`],["Reifen",e.tire.desc],["cw-Wert",jt(e.aero.cd,2)],e.aero.clA?["Abtrieb",`${jt(.5*1.225*e.aero.clA*(250/3.6)**2*.10197)} kg bei 250 km/h`]:null]],["Fahrleistungen",[["H\xF6chstgeschwindigkeit",`${jt(e.vmax)} km/h`+(e.vmaxNote?` (${Oe(e.vmaxNote)})`:"")],["0\u2013100 km/h",e.z100],["0\u2013200 km/h",e.z200]]]],l=e.id===this.app.carId,c=`<div class="cd-head"><div><div class="cd-maker">${Oe(e.maker)} \xB7 ${e.year}</div><div class="cd-name">${Oe(e.name)}</div><div class="cd-cat">${Oe(e.cat)}</div></div>
      <button class="choose ${l?"cur":""}">${l?"\u2713 Ausgew\xE4hlt":"Dieses Fahrzeug w\xE4hlen"}</button></div>
      <div class="cd-big"><div><b>${jt(e.ps)}</b><span>PS</span></div><div><b>${jt(n.peakTorque)}</b><span>Nm</span></div><div><b>${jt(e.vmax)}</b><span>km/h</span></div><div><b>${Oe(e.z100)}</b><span>0\u2013100</span></div></div>
      <canvas class="cd-curve" width="760" height="260"></canvas><div class="cd-grid">`;for(let[u,f]of o){c+=`<div class="cd-sec"><h4>${u}</h4><table>`;for(let d of f)d&&(c+=`<tr><td>${Oe(d[0])}</td><td>${Oe(d[1])}</td></tr>`);c+="</table></div>"}c+='</div><p class="note">Herstellerangaben (gerundet). Getriebe\xFCbersetzungen und die genaue Form der Drehmomentkurve sind, wo nicht ver\xF6ffentlicht, plausible N\xE4herungen.</p>',this.carDetail.innerHTML=c,this.carDetail.querySelector(".choose").onclick=()=>this._chooseCar(e.id),this._drawCurve(this.carDetail.querySelector(".cd-curve"),e)}_drawCurve(t,e){let n=t.getContext("2d"),i=t.width,r=t.height,a=e.engine,o={l:60,r:60,t:18,b:34},l=a.limiter*1.02,c=0,u=0,f=[];for(let m=0;m<=120;m++){let x=(a.kind==="ev"?0:a.idle)+(l-(a.kind==="ev"?0:a.idle))*m/120,M=yo(a,x),v=M*x*2*Math.PI/60/1e3;f.push([x,M,v]),c=Math.max(c,M),u=Math.max(u,v)}c*=1.1,u=Math.max(u,a.powerKW)*1.1;let d=m=>o.l+(i-o.l-o.r)*m/l,h=m=>r-o.b-(r-o.t-o.b)*m/c,g=m=>r-o.b-(r-o.t-o.b)*m/u;n.clearRect(0,0,i,r),n.fillStyle="rgba(255,255,255,0.03)",n.fillRect(o.l,o.t,i-o.l-o.r,r-o.t-o.b),n.font='13px "Rajdhani", "Segoe UI", sans-serif',n.fillStyle="#8b98a5",n.strokeStyle="rgba(255,255,255,0.08)",n.lineWidth=1;let y=l>12e3?2e3:l>3e3?1e3:250;n.textAlign="center";for(let m=0;m<=l;m+=y)n.beginPath(),n.moveTo(d(m),o.t),n.lineTo(d(m),r-o.b),n.stroke(),n.fillText(jt(m),d(m),r-o.b+18);a.kind!=="ev"&&(n.fillStyle="rgba(255,60,50,0.12)",n.fillRect(d(a.redline),o.t,d(l)-d(a.redline),r-o.t-o.b));let p=(m,x)=>{n.beginPath(),f.forEach((M,v)=>{let T=d(M[0]),w=m(M);v?n.lineTo(T,w):n.moveTo(T,w)}),n.strokeStyle=x,n.lineWidth=2.5,n.stroke()};p(m=>h(m[1]),"#36c5ff"),p(m=>g(m[2]),"#ff9f1c"),n.textAlign="left",n.fillStyle="#36c5ff",n.fillText(`Drehmoment (max. ${jt(a.peakTorque)} Nm)`,o.l+8,o.t+14),n.fillStyle="#ff9f1c",n.fillText(`Leistung (max. ${jt(a.powerKW)} kW)`,o.l+8,o.t+32),n.textAlign="right",n.fillStyle="#8b98a5",n.fillText("U/min",i-6,r-o.b+18)}_buildPlace(){let t=this.panes.place,e=pt("div","place-left",t);pt("h3","",e,"Ort suchen");let n=pt("div","search-row",e);this.searchIn=pt("input","search",n),this.searchIn.placeholder="z. B. Elbtunnel Hamburg, Stelvio, Alice Springs \u2026";let i=pt("button","btn",n,"Suchen");this.results=pt("div","results",e);let r=()=>this._search(this.searchIn.value.trim());i.onclick=r,this.searchIn.onkeydown=h=>{h.key==="Enter"&&r()},pt("h3","",e,"Koordinaten");let a=pt("div","search-row",e);this.coordIn=pt("input","search",a),this.coordIn.placeholder="Breite, L\xE4nge \u2013 z. B. 53.5652, 9.9088";let o=pt("button","btn",a,"Hinspringen");o.onclick=()=>{let h=this.coordIn.value.replace(/[°NnEe]/g,"").split(/[ ,;]+/).filter(Boolean).map(Number);h.length>=2&&isFinite(h[0])&&isFinite(h[1])&&Math.abs(h[0])<=85&&Math.abs(h[1])<=180?this._teleport({name:`${h[0].toFixed(4)}, ${h[1].toFixed(4)}`,lat:h[0],lon:h[1],road:"any"}):this.app.toast("Bitte Koordinaten als \u201EBreite, L\xE4nge\u201C eingeben")};let l=pt("div","map-row",e),c=pt("button","btn big",l,"\u{1F5FA}  Weltkarte \xF6ffnen \u2013 Ort anklicken");c.onclick=()=>this.openMap(),this.posInfo=pt("div","pos-info",e),pt("h3","",e,"Startrichtung");let u=pt("div","seg",e);this.headingSel="auto";for(let[h,g]of[["auto","Automatisch"],["0","Nord"],["90","Ost"],["180","S\xFCd"],["270","West"]]){let y=pt("button","segb"+(h==="auto"?" on":""),u,g);y.onclick=()=>{this.headingSel=h;for(let p of u.children)p.classList.toggle("on",p===y)}}let f=pt("div","place-right",t);pt("h3","",f,"Bekannte Strecken");let d=pt("div","preset-grid",f);for(let h of _s){let g=pt("button","preset",d);g.innerHTML=`<span class="rg">${Oe(h.region)}</span><b>${Oe(h.name)}</b><span>${Oe(h.desc)}</span>`,g.onclick=()=>this._teleport(h)}}_refreshPlace(){let t=this.app.position();this.posInfo.innerHTML=t?`Aktuelle Position: <b>${t.lat.toFixed(5)}, ${t.lon.toFixed(5)}</b>${t.place?" \xB7 "+Oe(t.place):""}`:""}_teleport(t){let e={...t};this.headingSel!=="auto"&&(e.heading=Number(this.headingSel)),this.app.teleport(e)}async _search(t){if(!t)return;this.results.innerHTML='<div class="muted">Suche \u2026</div>';let e=[];try{let n=await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(t)}&limit=8&lang=de`);if(!n.ok)throw new Error(n.status);e=(await n.json()).features.map(r=>{let a=r.properties,o=[a.name,a.street,a.city||a.county,a.state,a.country].filter(Boolean);return{name:[...new Set(o)].join(", "),lat:r.geometry.coordinates[1],lon:r.geometry.coordinates[0],kind:a.osm_value||a.type}})}catch{try{e=(await(await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=8&accept-language=de&q=${encodeURIComponent(t)}`)).json()).map(a=>({name:a.display_name,lat:+a.lat,lon:+a.lon,kind:a.type}))}catch{this.results.innerHTML='<div class="muted">Suche nicht erreichbar. Bitte Karte oder Koordinaten verwenden.</div>';return}}if(!e.length){this.results.innerHTML='<div class="muted">Nichts gefunden.</div>';return}this.results.innerHTML="";for(let n of e){let i=pt("button","result",this.results,`<b>${Oe(n.name)}</b><span>${Oe(n.kind||"")} \xB7 ${n.lat.toFixed(4)}, ${n.lon.toFixed(4)}</span>`);i.onclick=()=>this._teleport({name:n.name,lat:n.lat,lon:n.lon,road:"any"})}}async openMap(){if(!this.mapModal){let e=this.mapModal=pt("div","map-modal",document.body),n=pt("div","map-bar",e);pt("span","map-title",n,"Klicke auf eine Stra\xDFe, um dorthin zu springen"),this.mapGo=pt("button","btn primary",n,"Hierhin teleportieren"),this.mapGo.disabled=!0;let i=pt("button","btn",n,"Schlie\xDFen");i.onclick=()=>{e.style.display="none",this.isOpen||this.app.resumeFromMap()},this.mapEl=pt("div","map-canvas",e),this.mapGo.onclick=()=>{this.mapPick&&(e.style.display="none",this._teleport({...this.mapPick,road:"any"}))}}this.mapModal.style.display="";let t=this.app.position();try{if(window.maplibregl||await Og(),this.map)this.map.resize(),t&&this.map.jumpTo({center:[t.lon,t.lat],zoom:Math.max(this.map.getZoom(),11)});else{let e=window.maplibregl;this.map=new e.Map({container:this.mapEl,style:"https://tiles.openfreemap.org/styles/liberty",center:t?[t.lon,t.lat]:[9.9,53.55],zoom:t?12:4,attributionControl:{compact:!0}}),this.map.addControl(new e.NavigationControl,"top-right"),this.carMarker=new e.Marker({color:"#ff3b30"}),this.pickMarker=new e.Marker({color:"#36c5ff"}),this.map.on("click",n=>{this.mapPick={lat:n.lngLat.lat,lon:n.lngLat.lng,name:`${n.lngLat.lat.toFixed(4)}, ${n.lngLat.lng.toFixed(4)}`},this.pickMarker.setLngLat(n.lngLat).addTo(this.map),this.mapGo.disabled=!1}),this.map.on("dblclick",n=>{n.preventDefault(),this.mapGo.onclick()})}t&&this.carMarker.setLngLat([t.lon,t.lat]).addTo(this.map)}catch{this.mapEl.innerHTML='<div class="map-err">Die Karte konnte nicht geladen werden (keine Internetverbindung zu unpkg.com / openfreemap.org?).<br>Bitte die Ortssuche oder Koordinaten im Men\xFC verwenden.</div>'}}_buildTime(){let t=this.panes.time,e=pt("div","col",t),n=pt("div","col",t);pt("h3","",e,"Uhrzeit (Ortszeit)"),this.timeBig=pt("div","time-big",e),this.timeSl=pt("input","slider",e),Object.assign(this.timeSl,{type:"range",min:0,max:1439,step:5}),this.timeSl.oninput=()=>{this.app.setTime({hour:this.timeSl.value/60}),this._refreshTime()};let i=pt("div","seg",e);for(let[l,c]of[[6,"Morgen"],[8,"Berufsverkehr"],[12.5,"Mittag"],[17,"Feierabend"],[20.8,"D\xE4mmerung"],[23.5,"Nacht"]]){let u=pt("button","segb",i,c);u.onclick=()=>{this.app.setTime({hour:l}),this._refreshTime()}}pt("h3","",e,"Wochentag"),this.dayRow=pt("div","seg days",e),this.dayBtns=Ao.map((l,c)=>{let u=pt("button","segb",this.dayRow,l.slice(0,2));return u.title=l,u.onclick=()=>{this.app.setTime({weekday:c}),this._refreshTime()},u}),pt("h3","",e,"Datum (Sonnenstand & Jahreszeit)");let r=pt("div","search-row",e);this.dateIn=pt("input","search",r),this.dateIn.type="date",this.dateIn.onchange=()=>{this.dateIn.value&&(this.app.setTime({date:this.dateIn.value}),this._refreshTime())};let a=pt("button","btn",r,"Jetzt (echte Zeit)");a.onclick=()=>{this.app.setTime({now:!0}),this._refreshTime()},pt("h3","",e,"Zeitraffer"),this.speedRow=pt("div","seg",e),this.speedBtns=[[0,"Angehalten"],[1,"Echtzeit"],[10,"\xD710"],[60,"\xD760"],[600,"\xD7600"]].map(([l,c])=>{let u=pt("button","segb",this.speedRow,c);return u.onclick=()=>{this.app.setTime({timeScale:l}),this._refreshTime()},u.dataset.s=l,u}),pt("h3","",e,"Wetter"),this.wxRow=pt("div","seg",e),this.wxBtns=[["klar","Klar"],["leicht","Leicht bew\xF6lkt"],["bewoelkt","Bew\xF6lkt"],["dunst","Dunst"]].map(([l,c])=>{let u=pt("button","segb",this.wxRow,c);return u.onclick=()=>{this.app.setWeather(l),this._refreshTime()},u.dataset.k=l,u}),pt("h3","",n,"Verkehr");let o=pt("div","toggle-row",n);this.trafficBtn=pt("button","toggle",o),this.trafficBtn.onclick=()=>{this.app.setTraffic({enabled:!this.app.traffic.enabled}),this._refreshTime()},pt("span","muted",o,"Taste T schaltet den Verkehr jederzeit an/aus"),pt("label","lbl",n,"Verkehrsdichte"),this.densSl=pt("input","slider",n),Object.assign(this.densSl,{type:"range",min:.1,max:2.5,step:.05}),this.densSl.oninput=()=>{this.app.setTraffic({density:+this.densSl.value}),this._refreshTime()},pt("label","lbl",n,"Max. Fahrzeuge gleichzeitig"),this.maxSl=pt("input","slider",n),Object.assign(this.maxSl,{type:"range",min:20,max:220,step:10}),this.maxSl.oninput=()=>{this.app.setTraffic({max:+this.maxSl.value}),this._refreshTime()},this.trafficInfo=pt("div","traffic-info",n)}_refreshTime(){let t=this.app.timeInfo(),e=Math.floor(t.hour),n=Math.round((t.hour-e)*60)%60;this.timeBig.innerHTML=`${String(e).padStart(2,"0")}:${String(n).padStart(2,"0")} <small>${Ao[t.weekday]}, ${t.dateText}${t.tzText?" \xB7 "+t.tzText:""}</small>`,this.timeSl.value=Math.round(t.hour*60),this.dayBtns.forEach((c,u)=>c.classList.toggle("on",u===t.weekday)),this.dateIn.value=t.dateISO,this.speedBtns.forEach(c=>c.classList.toggle("on",+c.dataset.s===t.timeScale)),this.wxBtns.forEach(c=>c.classList.toggle("on",c.dataset.k===this.app.weather));let i=this.app.traffic;this.trafficBtn.textContent=i.enabled?"Verkehr: AN":"Verkehr: AUS",this.trafficBtn.classList.toggle("on",i.enabled),this.densSl.value=i.density,this.maxSl.value=i.maxVehicles;let r=this.app.trafficFactors(),a=c=>Math.round(c*100)+" %",o=`<div><span>Pkw-Aufkommen jetzt</span><b>${a(r.car)}</b></div><div><span>Lkw-Aufkommen jetzt</span><b>${a(r.truck)}</b></div>`;o+=`<div><span>Dichte</span><b>\xD7${jt(i.density,2)}</b></div><div><span>Max. Fahrzeuge</span><b>${i.maxVehicles}</b></div>`;let l=[];r.sundayBan&&l.push("Sonntagsfahrverbot: kaum Lkw auf den Autobahnen (ab 22 Uhr wieder mehr)."),t.weekday===5&&l.push("Samstag: weniger Lkw, Freizeitverkehr ab dem Vormittag."),t.weekday===4&&l.push("Freitag: starker Nachmittags- und Heimreiseverkehr."),t.weekday<5&&(t.hour>6.5&&t.hour<9||t.hour>16&&t.hour<18.5)&&l.push("Berufsverkehr: hohe Dichte in St\xE4dten und auf Autobahnen."),(t.hour<5||t.hour>22.5)&&l.push("Nachts: wenig Pkw, Lkw-Anteil auf Autobahnen relativ hoch."),l.push("In St\xE4dten fahren deutlich mehr Fahrzeuge als auf dem Land."),o+="<ul>"+l.map(c=>`<li>${Oe(c)}</li>`).join("")+"</ul>",this.trafficInfo.innerHTML=o}_buildSettings(){let t=this.panes.settings,e=this.app.settings,n=pt("div","col",t),i=pt("div","col",t),r=(l,c,u,f,d)=>{pt("h3","",l,c);let h=pt("div","seg",l),g=f.map(([p,m])=>{let x=pt("button","segb",h,m);return x.onclick=()=>{this.app.applySettings({[u]:p}),y(),d&&d(p)},x.dataset.v=JSON.stringify(p),x}),y=()=>g.forEach(p=>p.classList.toggle("on",p.dataset.v===JSON.stringify(this.app.settings[u])));y(),this._upd.push(y)},a=(l,c,u,f)=>{let d=pt("label","chk",l),h=pt("input","",d);h.type="checkbox",pt("span","",d,c+(f?`<small>${f}</small>`:"")),h.onchange=()=>this.app.applySettings({[u]:h.checked}),this._upd.push(()=>{h.checked=!!this.app.settings[u]})},o=(l,c,u,f,d,h,g)=>{let y=pt("label","lbl",l,c),p=pt("input","slider",l);Object.assign(p,{type:"range",min:f,max:d,step:h});let m=()=>{p.value=this.app.settings[u],y.textContent=`${c}: ${g(this.app.settings[u])}`};p.oninput=()=>{this.app.applySettings({[u]:+p.value}),m()},m(),this._upd.push(m)};this._upd=[],r(n,"Grafikqualit\xE4t","quality",[["low","Niedrig"],["medium","Mittel"],["high","Hoch"],["ultra","Ultra"]]),r(n,"Sichtweite (Kacheln)","radius",[[1,"Nah (\u2248 2 km)"],[2,"Mittel (\u2248 4 km)"],[3,"Weit (\u2248 6 km)"]]),o(n,"Aufl\xF6sung","renderScale",.5,1,.05,l=>Math.round(l*100)+" %"),o(n,"Sichtfeld","fov",50,85,1,l=>l+"\xB0"),a(n,"Schatten","shadows"),a(n,"B\xE4ume","trees"),a(n,"HUD anzeigen","hud","Taste O"),r(n,"Einheit","units",[["kmh","km/h"],["mph","mph"]]),r(i,"Getriebe","gearbox",[["auto","Automatik"],["manual","Manuell (E/Q)"]]),a(i,"Traktionskontrolle (TC)","tc","Taste J"),a(i,"Stabilit\xE4tskontrolle (ESP)","esc"),a(i,"Leitplanken auf Autobahnen","rails","Man kann die Autobahn nicht seitlich verlassen"),a(i,"Kollision mit Geb\xE4uden","collide"),o(i,"Lautst\xE4rke","volume",0,1,.05,l=>Math.round(l*100)+" %"),pt("p","note",i,"Tipp: Bei ruckelnder Darstellung Qualit\xE4t \u201ENiedrig\u201C, Sichtweite \u201ENah\u201C und Aufl\xF6sung 70 % w\xE4hlen.")}refreshSettings(){if(this._upd)for(let t of this._upd)t()}_buildKeys(){let t=this.panes.keys,e=[["W / \u2191","Gas"],["S / \u2193","Bremse \xB7 im Stand halten = R\xFCckw\xE4rtsgang"],["A D / \u2190 \u2192","Lenken"],["Leertaste","Handbremse"],["E / Shift","Hochschalten (manuell)"],["Q / Strg","Herunterschalten (manuell)"],["G","Automatik / manuell"],["C, 1\u20135","Kamera wechseln"],["Maus ziehen / Mausrad","Umschauen / Zoom"],["B","Nach hinten schauen"],["T","Verkehr an / aus"],["M","Weltkarte \u2013 \xFCberallhin teleportieren"],["R","Zur\xFCck auf die Stra\xDFe"],["L","Licht"],["H","Hupe"],["J","Traktionskontrolle an/aus"],["N","Zeitraffer umschalten"],["U","km/h \u2194 mph"],["K","Ton aus/an"],["O","HUD ein/aus"],["F","Vollbild"],["Esc / P","Men\xFC (Pause)"]],n=pt("table","keys",t);for(let[i,r]of e)n.innerHTML+=`<tr><td><kbd>${Oe(i)}</kbd></td><td>${Oe(r)}</td></tr>`;pt("p","note",t,"Gamepad: RT Gas \xB7 LT Bremse \xB7 linker Stick lenken \xB7 A Handbremse \xB7 RB/LB schalten \xB7 Y Kamera \xB7 B zur\xFCcksetzen \xB7 Start Men\xFC \xB7 Select Karte \xB7 rechter Stick umschauen.")}},fr=null;function Og(){return fr||(fr=new Promise((s,t)=>{let e=document.createElement("link");e.rel="stylesheet",e.href="https://unpkg.com/maplibre-gl@5/dist/maplibre-gl.css",document.head.appendChild(e);let n=document.createElement("script");n.src="https://unpkg.com/maplibre-gl@5/dist/maplibre-gl.js",n.onload=()=>s(),n.onerror=()=>{fr=null,t(new Error("MapLibre nicht ladbar"))},document.head.appendChild(n)}),fr)}var oc={low:{terrainN:32,texSize:512,maxTrees:500,shadowMap:1024,shadowBox:70},medium:{terrainN:48,texSize:1024,maxTrees:1400,shadowMap:2048,shadowBox:90},high:{terrainN:64,texSize:1024,maxTrees:2600,shadowMap:2048,shadowBox:110},ultra:{terrainN:64,texSize:2048,maxTrees:4e3,shadowMap:4096,shadowBox:140}},Ou={quality:"medium",radius:2,renderScale:1,fov:62,shadows:!0,trees:!0,hud:!0,units:"kmh",gearbox:"auto",tc:!0,esc:!0,rails:!0,collide:!0,volume:.7},Bu="weltfahrt.einstellungen.v1",Co=1/240,Bg={limousine:1550,kompakt:1250,kombi:1650,suv:2100,transporter:2800,sattelzug:32e3,bus:15e3},pr=s=>String(s).padStart(2,"0"),lc=class{constructor(){let t=this.params=new URLSearchParams(location.search);this.settings=this._loadSettings();let e=this.renderer=new lo({antialias:!0,powerPreference:"high-performance"});e.outputColorSpace=be,e.toneMapping=$s,e.shadowMap.enabled=this.settings.shadows,e.shadowMap.type=Ai,document.getElementById("view").appendChild(e.domElement),this.scene=new Mi,this.camera=new ze(this.settings.fov,innerWidth/innerHeight,.25,12e3),this.scene.add(this.camera);let n=oc[this.settings.quality];this.worldSettings={radius:this.settings.radius,quality:{terrainN:n.terrainN,texSize:n.texSize,trees:this.settings.trees,maxTrees:n.maxTrees,shadows:this.settings.shadows}},this.world=new go(e,this.scene,this.worldSettings),this.env=new So(e,this.scene),this.traffic=new _o(this.scene,this.world),this.input=new wo,this.input.attachCanvas(e.domElement),this.rig=new To(this.camera),this.rig.baseFov=this.settings.fov,this.hud=new Eo(document.getElementById("hud")),this.audio=new bo,this.tunnelLight=new Ks(16770752,0,45,1.4),this.scene.add(this.tunnelLight),this.weather="leicht",this.env.setWeather(this.weather),this.lightsMode="auto",this.tunnelF=0,this.started=!1,this.paused=!0,this.pending=null,this.freeze=!1,this.acc=0,this.fps=60,this.fpsAcc=0,this.fpsN=0,this.frame=0,this.cache={road:null,place:"",lat:0,lon:0};let i=new Date;this.time={y:i.getFullYear(),mo:i.getMonth(),d:i.getDate(),hour:t.has("hour")?+t.get("hour"):10.5,scale:1},this.carId=t.get("car")||localStorage.getItem("weltfahrt.auto")||"chiron-ss",this._makeCar(vo(this.carId)),this.lastPlace=_s[0],this.menu=new Ro(document.getElementById("menu"),this),this._bindInput(),this.applySettings({},!0),addEventListener("resize",()=>this._resize()),this._resize(),this.hud.setVisible(!1),this.worldReady=this.world.init({tiles:t.get("tiles")||void 0,tilejson:t.get("tilejson")||void 0,dem:t.get("dem")||void 0}).then(()=>{this.worldOk=!0}).catch(r=>{this.worldError=r,console.error(r)}),t.has("lat")&&t.has("lon")?this.lastPlace={name:"Start",lat:+t.get("lat"),lon:+t.get("lon"),heading:t.has("heading")?+t.get("heading"):void 0,road:t.get("road")||"any"}:t.has("preset")&&(this.lastPlace=_s.find(r=>r.id===t.get("preset"))||_s[0]),t.has("autostart")?(this.menu.close(),this.paused=!1,this.teleport(this.lastPlace)):this.menu.open("car"),this.last=performance.now(),this.renderer.setAnimationLoop(()=>this._loop()),window.__app=this}_loadSettings(){try{return{...Ou,...JSON.parse(localStorage.getItem(Bu)||"{}")}}catch{return{...Ou}}}applySettings(t,e=!1){let n=Object.assign(this.settings,t),i=oc[n.quality]||oc.medium,r=this.worldSettings.quality,a=!e&&(r.terrainN!==i.terrainN||r.texSize!==i.texSize||r.trees!==n.trees||r.maxTrees!==i.maxTrees);Object.assign(r,{terrainN:i.terrainN,texSize:i.texSize,trees:n.trees,maxTrees:i.maxTrees,shadows:n.shadows}),this.worldSettings.radius=n.radius,this.renderer.shadowMap.enabled=n.shadows,this.env.sun.shadow.mapSize.set(i.shadowMap,i.shadowMap),this.env.sun.shadow.map&&(this.env.sun.shadow.map.dispose(),this.env.sun.shadow.map=null),this.env.followShadow(null,n.shadows,i.shadowBox),this.world.setShadows(n.shadows),this.rig.baseFov=n.fov,this.hud.units=n.units,this.audio.setVolume(n.volume),this._resize(),!e&&this.started&&this.hud.setVisible(n.hud),this.env.setViewDistance(this.world.tileW?this.world.tileW*(n.radius+.7):4e3),a&&this.started&&this._reloadRegion("Qualit\xE4t ge\xE4ndert \u2013 lade Kacheln neu \u2026");try{localStorage.setItem(Bu,JSON.stringify(n))}catch(o){}this.menu&&this.menu.refreshSettings()}_resize(){let t=Math.min(devicePixelRatio||1,2)*(this.settings.renderScale||1);this.renderer.setPixelRatio(t),this.renderer.setSize(innerWidth,innerHeight),this.camera.aspect=innerWidth/innerHeight,this.camera.updateProjectionMatrix()}_bindInput(){let t=this.input;t.on("menu",()=>{this.menu.isOpen?this.closeMenu():this.openMenu()}),t.on("camera",()=>{let e=this.rig.next();this.toast("Kamera: "+e.name)});for(let e=1;e<=5;e++)t.on("cam"+e,()=>{let n=this.rig.set(e-1);this.toast("Kamera: "+n.name)});t.on("traffic",()=>{this.setTraffic({enabled:!this.traffic.enabled})}),t.on("map",()=>{this.started&&(this.paused=!0,this.input.enabled=!1,this.audio.suspend(),this.menu.openMap())}),t.on("lights",()=>{this.lightsMode=this.lightsMode==="auto"?"on":this.lightsMode==="on"?"off":"auto",this.toast("Licht: "+{auto:"Automatik",on:"an",off:"aus"}[this.lightsMode])}),t.on("reset",()=>this.resetToRoad()),t.on("fullscreen",()=>{document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen().catch(()=>{})}),t.on("gearbox",()=>{this.applySettings({gearbox:this.settings.gearbox==="auto"?"manual":"auto"}),this.toast("Getriebe: "+(this.settings.gearbox==="auto"?"Automatik":"manuell (E/Q)"))}),t.on("mute",()=>{this.audio.setMuted(!this.audio.muted),this.toast(this.audio.muted?"Ton aus":"Ton an")}),t.on("tc",()=>{this.applySettings({tc:!this.settings.tc}),this.toast("Traktionskontrolle "+(this.settings.tc?"an":"aus"))}),t.on("units",()=>this.applySettings({units:this.settings.units==="kmh"?"mph":"kmh"})),t.on("hud",()=>this.applySettings({hud:!this.settings.hud})),t.on("timeFast",()=>{let e=[1,60,600,0],n=e.indexOf(this.time.scale);this.setTime({timeScale:e[(n+1)%e.length]}),this.toast(this.time.scale===0?"Zeit angehalten":this.time.scale===1?"Zeit: Echtzeit":"Zeitraffer \xD7"+this.time.scale)})}toast(t){this.hud.toast(t)}openMenu(t){this.paused=!0,this.input.enabled=!1,this.audio.suspend(),this.hud.setVisible(!1),this.menu.open(t)}closeMenu(){this.audio.start(),this.audio.resume(),this.audio.setVolume(this.settings.volume),!this.started&&!this.pending&&this.teleport(this.lastPlace),this.menu.close(),this.paused=!1,this.input.enabled=!0,this.hud.setVisible(this.settings.hud),this.last=performance.now()}resumeFromMap(){this.paused=!1,this.input.enabled=!0,this.audio.resume(),this.last=performance.now()}_makeCar(t){let e=this.car;if(this.model){this.scene.remove(this.model.group);for(let r of this.model.trailers)this.scene.remove(r.group);let i=r=>r.traverse(a=>{a.geometry&&a.geometry.dispose()});i(this.model.group);for(let r of this.model.trailers)i(r.group)}let n=new Mo(t);e&&(n.reset(e.x,e.z,e.y,e.theta),n.u=Math.min(e.u,t.vmax/3.6*.9)),this.car=n,this.model=Eu(t,null),this.scene.add(this.model.group);for(let i of this.model.trailers)this.scene.add(i.group);this.model.group.visible=this.started;for(let i of this.model.trailers)i.group.visible=this.started;this.audio.setCar(t),this.rig.snap()}selectCar(t){let e=vo(t);this.carId=e.id;try{localStorage.setItem("weltfahrt.auto",e.id)}catch(n){}this._makeCar(e),this.started&&e.truck&&this.resetToRoad(!0),this.toast(`${e.maker} ${e.name} gew\xE4hlt`)}position(){if(this.started&&this.world.s)return{lat:this.cache.lat,lon:this.cache.lon,place:this.cache.place};let t=this.pending||this.lastPlace;return t?{lat:t.lat,lon:t.lon,place:t.name}:null}async teleport(t){if(this.lastPlace=t,this.pending={...t,t0:performance.now()},t.car&&t.car!==this.carId&&this.toast("Tipp: F\xFCr diese Strecke passt der "+vo(t.car).name+" (Men\xFC \u2192 Fahrzeug)."),this.menu&&this.menu.isOpen&&this.closeMenu(),this.traffic.clear(),this.hud.setLoading(!0,"Verbinde mit Kartenserver \u2026",0),await this.worldReady,this.worldError){this.hud.setLoading(!0,"Fehler: "+this.worldError.message+" \u2013 Internetverbindung pr\xFCfen und Seite neu laden.",0);return}if(this.pending!==null&&this.pending.lat===t.lat&&this.pending.lon===t.lon){let e=!1;if(this.world.s&&this.started&&Math.abs(Math.cos(t.lat*pe)/this.world.s-1)<.02){let n=this.world.fromLonLat(t.lon,t.lat);e=Math.hypot(n.x-this.car.x,n.z-this.car.z)<3e3}e||this.world.reset(t.lon,t.lat),this.env.setViewDistance(this.world.tileW*(this.settings.radius+.7)),this.pending.t0=performance.now(),this.pending.ready=!0}}_reloadRegion(t){let e=this.world.toLonLat(this.car.x,this.car.z),n=this.car.x,i=this.car.z;this.world.reset(e.lon,e.lat);let r=this.world.fromLonLat(e.lon,e.lat),a=r.x-n,o=r.z-i;this.car.x+=a,this.car.z+=o;for(let l of this.car.trailers)l.ax+=a,l.az+=o,l.hx+=a,l.hz+=o;this.traffic.clear(),this.env.setViewDistance(this.world.tileW*(this.settings.radius+.7)),this.freeze={t0:performance.now(),msg:t}}_roadFilters(t){let e=new Set(["motorway","trunk","primary","secondary","tertiary"]),n=[];return t==="motorway"&&n.push(i=>i.cls==="motorway"&&!i.ramp&&i.brunnel!=="tunnel"),t==="trunk"&&n.push(i=>(i.cls==="trunk"||i.cls==="primary"||i.cls==="motorway")&&!i.ramp&&i.brunnel!=="tunnel"),t==="primary"&&n.push(i=>e.has(i.cls)&&!i.ramp&&i.brunnel!=="tunnel"),t==="raceway"&&n.push(i=>i.cls==="raceway"),n.push(i=>i.cls!=="service"&&i.cls!=="track"&&i.brunnel!=="tunnel"&&i.len>15),n.push(i=>i.brunnel!=="tunnel"),n}_placeOnRoad(t,e,n,i,r=700){let a=null;for(let M of this._roadFilters(n))if(a=this.world.nearestRoad(t,e,r,M),a)break;if(!a)return!1;let o=a.e,l={};o.sample(a.along,l);let c=(M,v)=>Math.atan2(M,-v),u;if(o.oneway===1)u=1;else if(o.oneway===-1)u=-1;else if(i!=null){let M=i*pe;u=Math.abs(Math.atan2(Math.sin(c(l.tx,l.tz)-M),Math.cos(c(l.tx,l.tz)-M)))<=Math.PI/2?1:-1}else u=1;let f=l.tx*u,d=l.tz*u,h=o.tile&&o.tile.lht,g=o.oneway&&o.lanes>=3?1:0,y=hr(o,Math.min(g,o.lanes-1))*(h?-1:1),p=l.x+-d*y,m=l.z+f*y,x=Math.atan2(-d,f);return this.car.reset(p,m,l.y,x),this._syncModel(0),this.rig.snap(),!0}resetToRoad(t){if(!this.started)return;let e=this.car,n=(Math.atan2(Math.cos(e.theta),Math.sin(e.theta))/pe+360)%360;this._placeOnRoad(e.x,e.z,"any",n,1500)?t||this.toast("Zur\xFCck auf der Stra\xDFe"):t||this.toast("Keine Stra\xDFe in der N\xE4he gefunden")}_trySpawn(){let t=this.pending;if(!t.ready)return;let e=this.world.fromLonLat(t.lon,t.lat),n=this.world.progress||{loaded:0,total:1},i=(performance.now()-t.t0)/1e3;this.hud.setLoading(!0,`Lade echte Welt bei ${t.name||"Zielort"} \u2026 ${n.loaded}/${n.total} Kacheln`,n.total?n.loaded/n.total:0);let r=this.world.isReadyAround(e.x,e.z,1),a=this.world.tileAt(e.x,e.z);if(!r&&!(i>25&&a)){i>45&&this.hud.setLoading(!0,"Kartendaten laden sehr langsam oder sind nicht erreichbar \u2026 ("+n.loaded+"/"+n.total+")",n.loaded/Math.max(1,n.total));return}if(!this._placeOnRoad(e.x,e.z,t.road||"any",t.heading,900)){let l=this.world.terrainAt(e.x,e.z)||0;this.car.reset(e.x,e.z,l,0),this.toast("Keine Stra\xDFe in der N\xE4he \u2013 Start im Gel\xE4nde")}this.started=!0,this.model.group.visible=!0;for(let l of this.model.trailers)l.group.visible=!0;this.pending=null,this.hud.setLoading(!1),this.hud.setVisible(this.settings.hud&&!this.menu.isOpen),this.world.rebase(this.car.x,this.car.z),this.rig.snap(),this.traffic.spawnTimer=0,this._updateCache(!0),t.name&&this.toast(t.name)}_date(){return new Date(Date.UTC(this.time.y,this.time.mo,this.time.d))}_tz(){let t=this.position()||{lat:50,lon:10};return pu(t.lon,t.lat,new Date(Date.UTC(this.time.y,this.time.mo,this.time.d,12)))}_weekday(){return(this._date().getUTCDay()+6)%7}_addDays(t){let e=this._date();e.setUTCDate(e.getUTCDate()+t),this.time.y=e.getUTCFullYear(),this.time.mo=e.getUTCMonth(),this.time.d=e.getUTCDate()}utcMs(){return Date.UTC(this.time.y,this.time.mo,this.time.d)+(this.time.hour-this._tz())*36e5}timeInfo(){let t=this._tz(),e=t>=0?"+":"\u2212",n=Math.floor(Math.abs(t)),i=Math.round((Math.abs(t)-n)*60);return{hour:this.time.hour,weekday:this._weekday(),timeScale:this.time.scale,dateText:`${pr(this.time.d)}.${pr(this.time.mo+1)}.${this.time.y}`,dateISO:`${this.time.y}-${pr(this.time.mo+1)}-${pr(this.time.d)}`,tzText:`UTC${e}${n}${i?":"+pr(i):""}`}}setTime(t){if(t.now){let e=this._tz(),n=new Date(Date.now()+e*36e5);this.time.y=n.getUTCFullYear(),this.time.mo=n.getUTCMonth(),this.time.d=n.getUTCDate(),this.time.hour=n.getUTCHours()+n.getUTCMinutes()/60+n.getUTCSeconds()/3600}if(t.hour!==void 0&&(this.time.hour=(t.hour%24+24)%24),t.date){let[e,n,i]=t.date.split("-").map(Number);e&&n&&i&&(this.time.y=e,this.time.mo=n-1,this.time.d=i)}t.weekday!==void 0&&this._addDays(t.weekday-this._weekday()),t.timeScale!==void 0&&(this.time.scale=t.timeScale),this.traffic.spawnTimer=0}setWeather(t){this.weather=t,this.env.setWeather(t)}setTraffic(t){t.enabled!==void 0&&(this.traffic.enabled=t.enabled,this.toast(t.enabled?"Verkehr AN":"Verkehr AUS")),t.density!==void 0&&(this.traffic.density=t.density),t.max!==void 0&&(this.traffic.maxVehicles=t.max)}trafficFactors(){let t=this.position()||{lat:53,lon:10},e=this._weekday(),n=this.time.hour,i=t.lon>-10&&t.lon<30&&t.lat>35&&t.lat<60;return{car:Fi(n,e,!1,t.lon,t.lat),truck:Fi(n,e,!0,t.lon,t.lat),sundayBan:i&&e===6&&n<22}}_updateCache(t){if(!t&&this.frame%12!==0)return;let e=this.car,n=this.world.toLonLat(e.x,e.z);if(this.cache.lat=n.lat,this.cache.lon=n.lon,t||this.frame%24===0){let i=this.world.roadName(e.x,e.z);this.cache.road=i?{ref:i.ref,name:i.name,cls:i.cls}:e.onRoad?{ref:"",name:"",cls:e.onRoad.cls}:null}(t||this.frame%60===0)&&(this.cache.place=this.world.placeName(e.x,e.z))}_loop(){let t=performance.now(),e=(t-this.last)/1e3,n=Math.min(.1,e),i=this.perf||(this.perf={world:0,phys:0,traffic:0,render:0,frame:0}),r=performance.now();this.last=t,this.frame++,this.fpsAcc+=e,this.fpsN++,this.fpsAcc>.5&&(this.fps=Math.round(this.fpsN/this.fpsAcc),this.fpsAcc=0,this.fpsN=0);let a=this.world,o=this.car;if(!this.paused&&this.time.scale)for(this.time.hour+=n*this.time.scale/3600;this.time.hour>=24;)this.time.hour-=24,this._addDays(1);if(this.worldOk&&a.s)if(this.pending&&this.pending.ready){let x=a.fromLonLat(this.pending.lon,this.pending.lat);a.update(x,null),this._trySpawn()}else this.started&&a.update({x:o.x,z:o.z},{x:o.vx,z:o.vz});let l=performance.now();if(i.world=i.world*.9+(l-r)*.1,this.started&&!this.pending&&!this.freeze&&this.frame%60===0){let x=this.cache.lat;Math.abs(Math.cos(x*pe)/a.s-1)>.03&&this._reloadRegion("Neue Region \u2013 lade Kartendaten \u2026")}if(this.freeze){let x=a.progress||{loaded:0,total:1};if(this.hud.setLoading(!0,`${this.freeze.msg} ${x.loaded}/${x.total}`,x.loaded/Math.max(1,x.total)),a.isReadyAround(o.x,o.z,1)||performance.now()-this.freeze.t0>3e4){this.freeze=!1,this.hud.setLoading(!1);let M=a.groundAt(o.x,o.z,o.y+50,{});M.known&&(o.y=Math.max(o.y,M.h)),a.rebase(o.x,o.z),this.rig.snap()}}let c={autoGear:this.settings.gearbox==="auto"||o.ev,tc:this.settings.tc,esc:this.settings.esc,rails:this.settings.rails,collide:this.settings.collide},u=this.input.poll(n);if(this.started&&!this.paused&&!this.pending&&!this.freeze){this.acc+=n;let x=0,M=u.shiftUp,v=u.shiftDown;for(;this.acc>=Co&&x<40;){o.step(Co,u,a,c),u.shiftUp=!1,u.shiftDown=!1;for(let S of o.events)this.audio.event(S),S.type==="crash"&&(this.rig.shake=Math.max(this.rig.shake,S.v*.02));this.acc-=Co,x++}this.acc>Co*40&&(this.acc=0),(o.y<-500||!isFinite(o.x))&&this.resetToRoad(),this._updateCache(!1);let T={x:o.x,z:o.z,y:o.y,hx:o.fx,hz:o.fz,speed:o.u,len:o.spec.dims.L,w:o.spec.dims.W},w={hour:this.time.hour,weekday:this._weekday(),lon:this.cache.lon,lat:this.cache.lat},_=performance.now();if(i.phys=i.phys*.9+(_-l)*.1,this.traffic.update(n,T,w,a.origin,this.env.nightF),i.traffic=i.traffic*.9+(performance.now()-_)*.1,this._trafficCollisions(),this.audio.horn(u.horn),this.audio.update(n,o,{tunnel:this.tunnelF>.5}),Math.abs(o.x-a.origin.x)>1500||Math.abs(o.z-a.origin.z)>1500){let S=a.origin.x,C=a.origin.z;a.rebase(o.x,o.z),this.rig.pos.x-=a.origin.x-S,this.rig.pos.z-=a.origin.z-C,this.rig.cine&&(this.rig.cine.x-=a.origin.x-S,this.rig.cine.z-=a.origin.z-C)}}else this.started&&this.pending==null&&!this.freeze&&this.traffic._render(a.origin,this.env.nightF);if(this.started){this._syncModel(n);let x=this.input.takeMouse();this.camOverride?this.camOverride(this.camera,a.origin):this.rig.update(n,o,this.model,a,a.origin,x,u.lookBack)}else this.camera.position.set(0,2,0),this.camera.rotation.set(.12,t*3e-5,0,"YXZ");let d=this.started&&o.onRoad&&o.onRoad.brunnel==="tunnel";this.tunnelF+=((d?1:0)-this.tunnelF)*Math.min(1,n*3);let h=this.started?{x:o.x-a.origin.x,y:o.y,z:o.z-a.origin.z}:{x:0,y:0,z:0},g=this.position()||{lat:53.5,lon:10},y=this.env.update(n,this.utcMs(),g.lat,g.lon,this.camera.position,h,this.tunnelF);a.setNight(y.night);let p=this.lightsMode==="on"||this.lightsMode==="auto"&&(y.night>.25||this.tunnelF>.3);this.lightsOn=p,this.tunnelLight.position.set(h.x,h.y+4,h.z),this.tunnelLight.intensity=this.tunnelF*22,this.started&&this.settings.hud&&!this.menu.isOpen&&this.hud.update(o,{opts:c,lights:p,road:this.cache.road,place:this.cache.place,lat:this.cache.lat,lon:this.cache.lon,hour:this.time.hour,weekday:this._weekday(),dateText:this.timeInfo().dateText,timeScale:this.time.scale,trafficOn:this.traffic.enabled,trafficCount:this.traffic.vehicles.length,fps:this.fps,world:a,traffic:this.traffic,surfaceText:o.surface==="grass"?"Gel\xE4nde":o.surface==="gravel"?"Schotter":""});let m=performance.now();this.renderer.render(this.scene,this.camera),i.render=i.render*.9+(performance.now()-m)*.1,i.frame=i.frame*.9+(performance.now()-r)*.1}_syncModel(t){let e=this.car,n=this.model,i=this.world,r=n.group;r.position.set(e.x-i.origin.x,e.y,e.z-i.origin.z),r.rotation.set(e.pitch-e.dynPitch,e.theta-Math.PI/2,-e.roll-e.dynRoll,"YXZ");for(let o of n.wheels)o.front&&(o.pivot.rotation.y=e.delta),o.spin.rotation.x=-e.wheelRot;if(n.wing&&n.wing.userData.active){let o=Math.abs(e.u)*3.6,l=o>110?1:0,c=e.brake>.6&&o>120?1:0;n.wing.userData.up=(n.wing.userData.up||0)+(l-(n.wing.userData.up||0))*Math.min(1,t*3),n.wing.userData.air=(n.wing.userData.air||0)+(c-(n.wing.userData.air||0))*Math.min(1,t*6),n.wing.position.y=n.wing.userData.baseY+n.wing.userData.up*.14,n.wing.rotation.x=-.75*n.wing.userData.air}let a=e.brake>.05&&Math.abs(e.u)>.3||this.input.state.handbrake;n.tailMat&&(n.tailMat.emissiveIntensity=a?7:this.lightsOn?1.8:.4),n.headMat&&(n.headMat.emissiveIntensity=this.lightsOn?5:.8),n.lights&&n.lights.spot&&(n.lights.spot.intensity=this.lightsOn?320:0);for(let o=0;o<n.trailers.length;o++){let l=e.trailers[o],c=n.trailers[o];if(!l)continue;let u=i.groundAt(l.ax,l.az,e.y+1,this._ga||(this._ga={})),f=i.groundAt(l.hx,l.hz,e.y+1,this._gh||(this._gh={})),d=u.known?u.h:e.y,h=f.known?f.h:e.y;c.group.position.set(l.ax-i.origin.x,d,l.az-i.origin.z),c.group.rotation.set(Math.atan2(h-d,l.axleBack),l.phi-Math.PI/2,0,"YXZ");for(let g of c.wheels)g.spin.rotation.x=-e.wheelRot}}_trafficCollisions(){let t=this.car,e=this.traffic.collisions||[];for(let n of e){let i=n.v,r=t.m,a=Bg[i.type.name]||1600,o=a/(r+a);t.x+=n.nx*n.pen*o,t.z+=n.nz*n.pen*o;let l=t.vx,c=t.vz,u=i.hx*i.v,f=i.hz*i.v,d=(l-u)*n.nx+(c-f)*n.nz;if(d<0){let h=-1.25*d/(1/r+1/a);t._setWorldVel(l+n.nx*h/r,c+n.nz*h/r),t.yawRate+=(Math.random()-.5)*Math.min(2,-d*.08);let g=h/a;i.v=Math.max(0,i.v-g*Math.max(0,-(i.hx*n.nx+i.hz*n.nz))-g*.3),i.crashed=5,-d>1.5&&(this.audio.event({type:"crash",v:-d}),this.rig.shake=Math.max(this.rig.shake,-d*.02),t.crash=Math.max(t.crash,-d))}}}};function ku(){try{new lc}catch(s){console.error(s);let t=document.getElementById("fatal");t&&(t.style.display="",t.textContent="Start fehlgeschlagen: "+s.message+" \u2013 WebGL wird ben\xF6tigt (aktueller Chrome, Edge, Firefox oder Safari).")}}document.readyState==="loading"?document.addEventListener("DOMContentLoaded",ku):ku();})();
/*! Bundled license information:

three/build/three.core.js:
three/build/three.module.js:
  (**
   * @license
   * Copyright 2010-2026 Three.js Authors
   * SPDX-License-Identifier: MIT
   *)
*/
