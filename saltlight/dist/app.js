var Kp=0,qf=1,Yp=2;var jc=1,Jp=2,Go=3,Is=0,ti=1,Dn=2,Ta=0,Vo=1,Hr=2,Xf=3,jf=4,Zp=5;var Aa=100,$p=101,Qp=102,em=103,tm=104,nm=200,im=201,sm=202,rm=203,Kf=204,Yf=205,am=206,om=207,cm=208,lm=209,hm=210,um=211,fm=212,dm=213,pm=214,ph=0,mh=1,gh=2,To=3,bh=4,xh=5,vh=6,_h=7,Jf=0,mm=1,gm=2,es=0,Zf=1,$f=2,Qf=3,ed=4,td=5,nd=6,id=7,Lf="attached",bm="detached",sd=300,Ra=301,Wo=302,Oh=303,Bh=304,qn=1e3,Wn=1001,Ao=1002,nn=1003,kh=1004;var Ca=1005;var Bt=1006,qo=1007;var kn=1008;var li=1009,rd=1010,ad=1011,Xo=1012,zh=1013,Ei=1014,Wi=1015,hi=1016,Hh=1017,Gh=1018,Pa=1020,od=35902,cd=35899,ld=1021,hd=1022,bn=1023,sr=1026,dr=1027,jo=1028,Vh=1029,Gr=1030,Wh=1031;var qh=1033,Kc=33776,Yc=33777,Jc=33778,Zc=33779,Xh=35840,jh=35841,Kh=35842,Yh=35843,Jh=36196,Zh=37492,$h=37496,Qh=37488,eu=37489,$c=37490,tu=37491,nu=37808,iu=37809,su=37810,ru=37811,au=37812,ou=37813,cu=37814,lu=37815,hu=37816,uu=37817,fu=37818,du=37819,pu=37820,mu=37821,gu=36492,bu=36494,xu=36495,vu=36283,_u=36284,Qc=36285,yu=36286;var ma=2300,ga=2301,fh=2302,Ff=2303,Nf=2400,Uf=2401,Of=2402,xm=2500;var ud=0,el=1,Ko=2,vm=3200;var Mu=0,_m=1,qi="",tn="srgb",Qn="srgb-linear",Cc="linear",Yt="srgb";var dh=7680;var ym=519,Mm=512,Sm=513,wm=514,Yo=515,Em=516,Tm=517,fd=518,dd=519,pd=35044,pr=35048;var md="300 es",Zi=2e3,Ro=2001;function gb(i){for(let e=i.length-1;e>=0;--e)if(i[e]>=65535)return!0;return!1}function bb(i){return ArrayBuffer.isView(i)&&!(i instanceof DataView)}function Co(i){return document.createElementNS("http://www.w3.org/1999/xhtml",i)}function Am(){let i=Co("canvas");return i.style.display="block",i}var sp={},Po=null;function Pc(...i){let e="THREE."+i.shift();Po?Po("log",e,...i):console.log(e,...i)}function Rm(i){let e=i[0];if(typeof e=="string"&&e.startsWith("TSL:")){let t=i[1];t&&t.isStackTrace?i[0]+=" "+t.getLocation():i[1]='Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.'}return i}function dt(...i){i=Rm(i);let e="THREE."+i.shift();if(Po)Po("warn",e,...i);else{let t=i[0];t&&t.isStackTrace?console.warn(t.getError(e)):console.warn(e,...i)}}function wt(...i){i=Rm(i);let e="THREE."+i.shift();if(Po)Po("error",e,...i);else{let t=i[0];t&&t.isStackTrace?console.error(t.getError(e)):console.error(e,...i)}}function pa(...i){let e=i.join(" ");e in sp||(sp[e]=!0,dt(...i))}function Cm(i,e,t){return new Promise(function(n,s){function r(){switch(i.clientWaitSync(e,i.SYNC_FLUSH_COMMANDS_BIT,0)){case i.WAIT_FAILED:s();break;case i.TIMEOUT_EXPIRED:setTimeout(r,t);break;default:n()}}setTimeout(r,t)})}var Pm={[ph]:ph,[gh]:vh,[bh]:bh,[To]:xh,[mh]:mh,[vh]:gh,[_h]:_h,[xh]:To},Es=class{addEventListener(e,t){this._listeners===void 0&&(this._listeners={});let n=this._listeners;n[e]===void 0&&(n[e]=[]),n[e].indexOf(t)===-1&&n[e].push(t)}hasEventListener(e,t){let n=this._listeners;return n===void 0?!1:n[e]!==void 0&&n[e].indexOf(t)!==-1}removeEventListener(e,t){let n=this._listeners;if(n===void 0)return;let s=n[e];if(s!==void 0){let r=s.indexOf(t);r!==-1&&s.splice(r,1)}}dispatchEvent(e){let t=this._listeners;if(t===void 0)return;let n=t[e.type];if(n!==void 0){e.target=this;let s=n.slice(0);for(let r=0,a=s.length;r<a;r++)s[r].call(this,e);e.target=null}}},oi=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"],rp=1234567,Ac=Math.PI/180,ba=180/Math.PI;function Ds(){let i=Math.random()*4294967295|0,e=Math.random()*4294967295|0,t=Math.random()*4294967295|0,n=Math.random()*4294967295|0;return(oi[i&255]+oi[i>>8&255]+oi[i>>16&255]+oi[i>>24&255]+"-"+oi[e&255]+oi[e>>8&255]+"-"+oi[e>>16&15|64]+oi[e>>24&255]+"-"+oi[t&63|128]+oi[t>>8&255]+"-"+oi[t>>16&255]+oi[t>>24&255]+oi[n&255]+oi[n>>8&255]+oi[n>>16&255]+oi[n>>24&255]).toLowerCase()}function Dt(i,e,t){return Math.max(e,Math.min(t,i))}function gd(i,e){return(i%e+e)%e}function xb(i,e,t,n,s){return n+(i-e)*(s-n)/(t-e)}function vb(i,e,t){return i!==e?(t-i)/(e-i):0}function Rc(i,e,t){return(1-t)*i+t*e}function _b(i,e,t,n){return Rc(i,e,1-Math.exp(-t*n))}function yb(i,e=1){return e-Math.abs(gd(i,e*2)-e)}function Mb(i,e,t){return i<=e?0:i>=t?1:(i=(i-e)/(t-e),i*i*(3-2*i))}function Sb(i,e,t){return i<=e?0:i>=t?1:(i=(i-e)/(t-e),i*i*i*(i*(i*6-15)+10))}function wb(i,e){return i+Math.floor(Math.random()*(e-i+1))}function Eb(i,e){return i+Math.random()*(e-i)}function Tb(i){return i*(.5-Math.random())}function Ab(i){i!==void 0&&(rp=i);let e=rp+=1831565813;return e=Math.imul(e^e>>>15,e|1),e^=e+Math.imul(e^e>>>7,e|61),((e^e>>>14)>>>0)/4294967296}function Rb(i){return i*Ac}function Cb(i){return i*ba}function Pb(i){return i>0&&Number.isInteger(i)&&2**Math.round(Math.log2(i))===i}function Ib(i){return Math.pow(2,Math.ceil(Math.log(i)/Math.LN2))}function bd(i){return Math.pow(2,Math.floor(Math.log(i)/Math.LN2))}function Db(i,e,t,n,s){let r=Math.cos,a=Math.sin,o=r(t/2),c=a(t/2),l=r((e+n)/2),h=a((e+n)/2),u=r((e-n)/2),f=a((e-n)/2),d=r((n-e)/2),m=a((n-e)/2);switch(s){case"XYX":i.set(o*h,c*u,c*f,o*l);break;case"YZY":i.set(c*f,o*h,c*u,o*l);break;case"ZXZ":i.set(c*u,c*f,o*h,o*l);break;case"XZX":i.set(o*h,c*m,c*d,o*l);break;case"YXY":i.set(c*d,o*h,c*m,o*l);break;case"ZYZ":i.set(c*m,c*d,o*h,o*l);break;default:dt("MathUtils: .setQuaternionFromProperEuler() encountered an unknown order: "+s)}}function Su(i){switch(i.constructor){case Uint32Array:return 4294967295;case Uint16Array:return 65535;case Uint8Array:case Uint8ClampedArray:return 255;case Int32Array:return 2147483647;case Int16Array:return 32767;case Int8Array:return 127;default:return}}function xd(i,e){if(e.constructor===Float32Array)return i;let t=Su(e);if(t===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.max(i/t,-1)}function vd(i,e){if(e.constructor===Float32Array)return i;let t=Su(e);if(t===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.round(i*t)}var wu={DEG2RAD:Ac,RAD2DEG:ba,generateUUID:Ds,clamp:Dt,euclideanModulo:gd,mapLinear:xb,inverseLerp:vb,lerp:Rc,damp:_b,pingpong:yb,smoothstep:Mb,smootherstep:Sb,randInt:wb,randFloat:Eb,randFloatSpread:Tb,seededRandom:Ab,degToRad:Rb,radToDeg:Cb,isPowerOfTwo:Pb,ceilPowerOfTwo:Ib,floorPowerOfTwo:bd,setQuaternionFromProperEuler:Db,normalize:vd,denormalize:xd},ut=class{static{this.prototype.isVector2=!0}constructor(e=0,t=0){this.x=e,this.y=t}get width(){return this.x}set width(e){this.x=e}get height(){return this.y}set height(e){this.y=e}set(e,t){return this.x=e,this.y=t,this}setScalar(e){return this.x=e,this.y=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;default:throw new Error("THREE.Vector2: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;default:throw new Error("THREE.Vector2: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y)}copy(e){return this.x=e.x,this.y=e.y,this}add(e){return this.x+=e.x,this.y+=e.y,this}addScalar(e){return this.x+=e,this.y+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this}subScalar(e){return this.x-=e,this.y-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this}multiply(e){return this.x*=e.x,this.y*=e.y,this}multiplyScalar(e){return this.x*=e,this.y*=e,this}divide(e){return this.x/=e.x,this.y/=e.y,this}divideScalar(e){return this.multiplyScalar(1/e)}applyMatrix3(e){let t=this.x,n=this.y,s=e.elements;return this.x=s[0]*t+s[3]*n+s[6],this.y=s[1]*t+s[4]*n+s[7],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this}clamp(e,t){return this.x=Dt(this.x,e.x,t.x),this.y=Dt(this.y,e.y,t.y),this}clampScalar(e,t){return this.x=Dt(this.x,e,t),this.y=Dt(this.y,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(Dt(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(e){return this.x*e.x+this.y*e.y}cross(e){return this.x*e.y-this.y*e.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(Dt(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y;return t*t+n*n}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this}equals(e){return e.x===this.x&&e.y===this.y}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this}rotateAround(e,t){let n=Math.cos(t),s=Math.sin(t),r=this.x-e.x,a=this.y-e.y;return this.x=r*n-a*s+e.x,this.y=r*s+a*n+e.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},sn=class{constructor(e=0,t=0,n=0,s=1){this.isQuaternion=!0,this._x=e,this._y=t,this._z=n,this._w=s}static slerpFlat(e,t,n,s,r,a,o){let c=n[s+0],l=n[s+1],h=n[s+2],u=n[s+3],f=r[a+0],d=r[a+1],m=r[a+2],x=r[a+3];if(u!==x||c!==f||l!==d||h!==m){let g=c*f+l*d+h*m+u*x;g<0&&(f=-f,d=-d,m=-m,x=-x,g=-g);let p=1-o;if(g<.9995){let b=Math.acos(g),y=Math.sin(b);p=Math.sin(p*b)/y,o=Math.sin(o*b)/y,c=c*p+f*o,l=l*p+d*o,h=h*p+m*o,u=u*p+x*o}else{c=c*p+f*o,l=l*p+d*o,h=h*p+m*o,u=u*p+x*o;let b=1/Math.sqrt(c*c+l*l+h*h+u*u);c*=b,l*=b,h*=b,u*=b}}e[t]=c,e[t+1]=l,e[t+2]=h,e[t+3]=u}static multiplyQuaternionsFlat(e,t,n,s,r,a){let o=n[s],c=n[s+1],l=n[s+2],h=n[s+3],u=r[a],f=r[a+1],d=r[a+2],m=r[a+3];return e[t]=o*m+h*u+c*d-l*f,e[t+1]=c*m+h*f+l*u-o*d,e[t+2]=l*m+h*d+o*f-c*u,e[t+3]=h*m-o*u-c*f-l*d,e}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get w(){return this._w}set w(e){this._w=e,this._onChangeCallback()}set(e,t,n,s){return this._x=e,this._y=t,this._z=n,this._w=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(e){return this._x=e.x,this._y=e.y,this._z=e.z,this._w=e.w,this._onChangeCallback(),this}setFromEuler(e,t=!0){let n=e._x,s=e._y,r=e._z,a=e._order,o=Math.cos,c=Math.sin,l=o(n/2),h=o(s/2),u=o(r/2),f=c(n/2),d=c(s/2),m=c(r/2);switch(a){case"XYZ":this._x=f*h*u+l*d*m,this._y=l*d*u-f*h*m,this._z=l*h*m+f*d*u,this._w=l*h*u-f*d*m;break;case"YXZ":this._x=f*h*u+l*d*m,this._y=l*d*u-f*h*m,this._z=l*h*m-f*d*u,this._w=l*h*u+f*d*m;break;case"ZXY":this._x=f*h*u-l*d*m,this._y=l*d*u+f*h*m,this._z=l*h*m+f*d*u,this._w=l*h*u-f*d*m;break;case"ZYX":this._x=f*h*u-l*d*m,this._y=l*d*u+f*h*m,this._z=l*h*m-f*d*u,this._w=l*h*u+f*d*m;break;case"YZX":this._x=f*h*u+l*d*m,this._y=l*d*u+f*h*m,this._z=l*h*m-f*d*u,this._w=l*h*u-f*d*m;break;case"XZY":this._x=f*h*u-l*d*m,this._y=l*d*u-f*h*m,this._z=l*h*m+f*d*u,this._w=l*h*u+f*d*m;break;default:dt("Quaternion: .setFromEuler() encountered an unknown order: "+a)}return t===!0&&this._onChangeCallback(),this}setFromAxisAngle(e,t){let n=t/2,s=Math.sin(n);return this._x=e.x*s,this._y=e.y*s,this._z=e.z*s,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(e){let t=e.elements,n=t[0],s=t[4],r=t[8],a=t[1],o=t[5],c=t[9],l=t[2],h=t[6],u=t[10],f=n+o+u;if(f>0){let d=.5/Math.sqrt(f+1);this._w=.25/d,this._x=(h-c)*d,this._y=(r-l)*d,this._z=(a-s)*d}else if(n>o&&n>u){let d=2*Math.sqrt(1+n-o-u);this._w=(h-c)/d,this._x=.25*d,this._y=(s+a)/d,this._z=(r+l)/d}else if(o>u){let d=2*Math.sqrt(1+o-n-u);this._w=(r-l)/d,this._x=(s+a)/d,this._y=.25*d,this._z=(c+h)/d}else{let d=2*Math.sqrt(1+u-n-o);this._w=(a-s)/d,this._x=(r+l)/d,this._y=(c+h)/d,this._z=.25*d}return this._onChangeCallback(),this}setFromUnitVectors(e,t){let n=e.dot(t)+1;return n<1e-8?(n=0,Math.abs(e.x)>Math.abs(e.z)?(this._x=-e.y,this._y=e.x,this._z=0,this._w=n):(this._x=0,this._y=-e.z,this._z=e.y,this._w=n)):(this._x=e.y*t.z-e.z*t.y,this._y=e.z*t.x-e.x*t.z,this._z=e.x*t.y-e.y*t.x,this._w=n),this.normalize()}angleTo(e){return 2*Math.acos(Math.abs(Dt(this.dot(e),-1,1)))}rotateTowards(e,t){let n=this.angleTo(e);if(n===0)return this;let s=Math.min(1,t/n);return this.slerp(e,s),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(e){return this._x*e._x+this._y*e._y+this._z*e._z+this._w*e._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let e=this.length();return e===0?(this._x=0,this._y=0,this._z=0,this._w=1):(e=1/e,this._x=this._x*e,this._y=this._y*e,this._z=this._z*e,this._w=this._w*e),this._onChangeCallback(),this}multiply(e){return this.multiplyQuaternions(this,e)}premultiply(e){return this.multiplyQuaternions(e,this)}multiplyQuaternions(e,t){let n=e._x,s=e._y,r=e._z,a=e._w,o=t._x,c=t._y,l=t._z,h=t._w;return this._x=n*h+a*o+s*l-r*c,this._y=s*h+a*c+r*o-n*l,this._z=r*h+a*l+n*c-s*o,this._w=a*h-n*o-s*c-r*l,this._onChangeCallback(),this}slerp(e,t){let n=e._x,s=e._y,r=e._z,a=e._w,o=this.dot(e);o<0&&(n=-n,s=-s,r=-r,a=-a,o=-o);let c=1-t;if(o<.9995){let l=Math.acos(o),h=Math.sin(l);c=Math.sin(c*l)/h,t=Math.sin(t*l)/h,this._x=this._x*c+n*t,this._y=this._y*c+s*t,this._z=this._z*c+r*t,this._w=this._w*c+a*t,this._onChangeCallback()}else this._x=this._x*c+n*t,this._y=this._y*c+s*t,this._z=this._z*c+r*t,this._w=this._w*c+a*t,this.normalize();return this}slerpQuaternions(e,t,n){return this.copy(e).slerp(t,n)}random(){let e=2*Math.PI*Math.random(),t=2*Math.PI*Math.random(),n=Math.random(),s=Math.sqrt(1-n),r=Math.sqrt(n);return this.set(s*Math.sin(e),s*Math.cos(e),r*Math.sin(t),r*Math.cos(t))}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._w===this._w}fromArray(e,t=0){return this._x=e[t],this._y=e[t+1],this._z=e[t+2],this._w=e[t+3],this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._w,e}fromBufferAttribute(e,t){return this._x=e.getX(t),this._y=e.getY(t),this._z=e.getZ(t),this._w=e.getW(t),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},U=class{static{this.prototype.isVector3=!0}constructor(e=0,t=0,n=0){this.x=e,this.y=t,this.z=n}set(e,t,n){return n===void 0&&(n=this.z),this.x=e,this.y=t,this.z=n,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;default:throw new Error("THREE.Vector3: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("THREE.Vector3: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this}multiplyVectors(e,t){return this.x=e.x*t.x,this.y=e.y*t.y,this.z=e.z*t.z,this}applyEuler(e){return this.applyQuaternion(ap.setFromEuler(e))}applyAxisAngle(e,t){return this.applyQuaternion(ap.setFromAxisAngle(e,t))}applyMatrix3(e){let t=this.x,n=this.y,s=this.z,r=e.elements;return this.x=r[0]*t+r[3]*n+r[6]*s,this.y=r[1]*t+r[4]*n+r[7]*s,this.z=r[2]*t+r[5]*n+r[8]*s,this}applyNormalMatrix(e){return this.applyMatrix3(e).normalize()}applyMatrix4(e){let t=this.x,n=this.y,s=this.z,r=e.elements,a=1/(r[3]*t+r[7]*n+r[11]*s+r[15]);return this.x=(r[0]*t+r[4]*n+r[8]*s+r[12])*a,this.y=(r[1]*t+r[5]*n+r[9]*s+r[13])*a,this.z=(r[2]*t+r[6]*n+r[10]*s+r[14])*a,this}applyQuaternion(e){let t=this.x,n=this.y,s=this.z,r=e.x,a=e.y,o=e.z,c=e.w,l=2*(a*s-o*n),h=2*(o*t-r*s),u=2*(r*n-a*t);return this.x=t+c*l+a*u-o*h,this.y=n+c*h+o*l-r*u,this.z=s+c*u+r*h-a*l,this}project(e){return this.applyMatrix4(e.matrixWorldInverse).applyMatrix4(e.projectionMatrix)}unproject(e){return this.applyMatrix4(e.projectionMatrixInverse).applyMatrix4(e.matrixWorld)}transformDirection(e){let t=this.x,n=this.y,s=this.z,r=e.elements;return this.x=r[0]*t+r[4]*n+r[8]*s,this.y=r[1]*t+r[5]*n+r[9]*s,this.z=r[2]*t+r[6]*n+r[10]*s,this.normalize()}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this}divideScalar(e){return this.multiplyScalar(1/e)}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this}clamp(e,t){return this.x=Dt(this.x,e.x,t.x),this.y=Dt(this.y,e.y,t.y),this.z=Dt(this.z,e.z,t.z),this}clampScalar(e,t){return this.x=Dt(this.x,e,t),this.y=Dt(this.y,e,t),this.z=Dt(this.z,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(Dt(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this}cross(e){return this.crossVectors(this,e)}crossVectors(e,t){let n=e.x,s=e.y,r=e.z,a=t.x,o=t.y,c=t.z;return this.x=s*c-r*o,this.y=r*a-n*c,this.z=n*o-s*a,this}projectOnVector(e){let t=e.lengthSq();if(t===0)return this.set(0,0,0);let n=e.dot(this)/t;return this.copy(e).multiplyScalar(n)}projectOnPlane(e){return rf.copy(this).projectOnVector(e),this.sub(rf)}reflect(e){return this.sub(rf.copy(e).multiplyScalar(2*this.dot(e)))}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(Dt(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y,s=this.z-e.z;return t*t+n*n+s*s}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)+Math.abs(this.z-e.z)}setFromSpherical(e){return this.setFromSphericalCoords(e.radius,e.phi,e.theta)}setFromSphericalCoords(e,t,n){let s=Math.sin(t)*e;return this.x=s*Math.sin(n),this.y=Math.cos(t)*e,this.z=s*Math.cos(n),this}setFromCylindrical(e){return this.setFromCylindricalCoords(e.radius,e.theta,e.y)}setFromCylindricalCoords(e,t,n){return this.x=e*Math.sin(t),this.y=n,this.z=e*Math.cos(t),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this}setFromMatrixScale(e){let t=this.setFromMatrixColumn(e,0).length(),n=this.setFromMatrixColumn(e,1).length(),s=this.setFromMatrixColumn(e,2).length();return this.x=t,this.y=n,this.z=s,this}setFromMatrixColumn(e,t){return this.fromArray(e.elements,t*4)}setFromMatrix3Column(e,t){return this.fromArray(e.elements,t*3)}setFromEuler(e){return this.x=e._x,this.y=e._y,this.z=e._z,this}setFromColor(e){return this.x=e.r,this.y=e.g,this.z=e.b,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let e=Math.random()*Math.PI*2,t=Math.random()*2-1,n=Math.sqrt(1-t*t);return this.x=n*Math.cos(e),this.y=t,this.z=n*Math.sin(e),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},rf=new U,ap=new sn,Mt=class{static{this.prototype.isMatrix3=!0}constructor(e,t,n,s,r,a,o,c,l){this.elements=[1,0,0,0,1,0,0,0,1],e!==void 0&&this.set(e,t,n,s,r,a,o,c,l)}set(e,t,n,s,r,a,o,c,l){let h=this.elements;return h[0]=e,h[1]=s,h[2]=o,h[3]=t,h[4]=r,h[5]=c,h[6]=n,h[7]=a,h[8]=l,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],this}extractBasis(e,t,n){return e.setFromMatrix3Column(this,0),t.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(e){let t=e.elements;return this.set(t[0],t[4],t[8],t[1],t[5],t[9],t[2],t[6],t[10]),this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,s=t.elements,r=this.elements,a=n[0],o=n[3],c=n[6],l=n[1],h=n[4],u=n[7],f=n[2],d=n[5],m=n[8],x=s[0],g=s[3],p=s[6],b=s[1],y=s[4],_=s[7],S=s[2],T=s[5],v=s[8];return r[0]=a*x+o*b+c*S,r[3]=a*g+o*y+c*T,r[6]=a*p+o*_+c*v,r[1]=l*x+h*b+u*S,r[4]=l*g+h*y+u*T,r[7]=l*p+h*_+u*v,r[2]=f*x+d*b+m*S,r[5]=f*g+d*y+m*T,r[8]=f*p+d*_+m*v,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[3]*=e,t[6]*=e,t[1]*=e,t[4]*=e,t[7]*=e,t[2]*=e,t[5]*=e,t[8]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[1],s=e[2],r=e[3],a=e[4],o=e[5],c=e[6],l=e[7],h=e[8];return t*a*h-t*o*l-n*r*h+n*o*c+s*r*l-s*a*c}invert(){let e=this.elements,t=e[0],n=e[1],s=e[2],r=e[3],a=e[4],o=e[5],c=e[6],l=e[7],h=e[8],u=h*a-o*l,f=o*c-h*r,d=l*r-a*c,m=t*u+n*f+s*d;if(m===0)return this.set(0,0,0,0,0,0,0,0,0);let x=1/m;return e[0]=u*x,e[1]=(s*l-h*n)*x,e[2]=(o*n-s*a)*x,e[3]=f*x,e[4]=(h*t-s*c)*x,e[5]=(s*r-o*t)*x,e[6]=d*x,e[7]=(n*c-l*t)*x,e[8]=(a*t-n*r)*x,this}transpose(){let e,t=this.elements;return e=t[1],t[1]=t[3],t[3]=e,e=t[2],t[2]=t[6],t[6]=e,e=t[5],t[5]=t[7],t[7]=e,this}getNormalMatrix(e){return this.setFromMatrix4(e).invert().transpose()}transposeIntoArray(e){let t=this.elements;return e[0]=t[0],e[1]=t[3],e[2]=t[6],e[3]=t[1],e[4]=t[4],e[5]=t[7],e[6]=t[2],e[7]=t[5],e[8]=t[8],this}setUvTransform(e,t,n,s,r,a,o){let c=Math.cos(r),l=Math.sin(r);return this.set(n*c,n*l,-n*(c*a+l*o)+a+e,-s*l,s*c,-s*(-l*a+c*o)+o+t,0,0,1),this}scale(e,t){return pa("Matrix3: .scale() is deprecated. Use .makeScale() instead."),this.premultiply(af.makeScale(e,t)),this}rotate(e){return pa("Matrix3: .rotate() is deprecated. Use .makeRotation() instead."),this.premultiply(af.makeRotation(-e)),this}translate(e,t){return pa("Matrix3: .translate() is deprecated. Use .makeTranslation() instead."),this.premultiply(af.makeTranslation(e,t)),this}makeTranslation(e,t){return e.isVector2?this.set(1,0,e.x,0,1,e.y,0,0,1):this.set(1,0,e,0,1,t,0,0,1),this}makeRotation(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,n,t,0,0,0,1),this}makeScale(e,t){return this.set(e,0,0,0,t,0,0,0,1),this}equals(e){let t=this.elements,n=e.elements;for(let s=0;s<9;s++)if(t[s]!==n[s])return!1;return!0}fromArray(e,t=0){for(let n=0;n<9;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e}clone(){return new this.constructor().fromArray(this.elements)}},af=new Mt,op=new Mt().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),cp=new Mt().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);function Lb(){let i={enabled:!0,workingColorSpace:Qn,spaces:{},convert:function(s,r,a){return this.enabled===!1||r===a||!r||!a||(this.spaces[r].transfer===Yt&&(s.r=ir(s.r),s.g=ir(s.g),s.b=ir(s.b)),this.spaces[r].primaries!==this.spaces[a].primaries&&(s.applyMatrix3(this.spaces[r].toXYZ),s.applyMatrix3(this.spaces[a].fromXYZ)),this.spaces[a].transfer===Yt&&(s.r=Eo(s.r),s.g=Eo(s.g),s.b=Eo(s.b))),s},workingToColorSpace:function(s,r){return this.convert(s,this.workingColorSpace,r)},colorSpaceToWorking:function(s,r){return this.convert(s,r,this.workingColorSpace)},getPrimaries:function(s){return this.spaces[s].primaries},getTransfer:function(s){return s===qi?Cc:this.spaces[s].transfer},getToneMappingMode:function(s){return this.spaces[s].outputColorSpaceConfig.toneMappingMode||"standard"},getLuminanceCoefficients:function(s,r=this.workingColorSpace){return s.fromArray(this.spaces[r].luminanceCoefficients)},define:function(s){Object.assign(this.spaces,s)},_getMatrix:function(s,r,a){return s.copy(this.spaces[a].fromXYZ).multiply(this.spaces[r].toXYZ)},_getDrawingBufferColorSpace:function(s){return this.spaces[s].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(s=this.workingColorSpace){return this.spaces[s].workingColorSpaceConfig.unpackColorSpace}},e=[.64,.33,.3,.6,.15,.06],t=[.2126,.7152,.0722],n=[.3127,.329];return i.define({[Qn]:{primaries:e,whitePoint:n,transfer:Cc,toXYZ:op,fromXYZ:cp,luminanceCoefficients:t,workingColorSpaceConfig:{unpackColorSpace:tn},outputColorSpaceConfig:{drawingBufferColorSpace:tn}},[tn]:{primaries:e,whitePoint:n,transfer:Yt,toXYZ:op,fromXYZ:cp,luminanceCoefficients:t,outputColorSpaceConfig:{drawingBufferColorSpace:tn}}}),i}var It=Lb();function ir(i){return i<.04045?i*.0773993808:Math.pow(i*.9478672986+.0521327014,2.4)}function Eo(i){return i<.0031308?i*12.92:1.055*Math.pow(i,.41666)-.055}var ao,yh=class{static getDataURL(e,t="image/png"){if(/^data:/i.test(e.src)||typeof HTMLCanvasElement>"u")return e.src;let n;if(e instanceof HTMLCanvasElement)n=e;else{ao===void 0&&(ao=Co("canvas")),ao.width=e.width,ao.height=e.height;let s=ao.getContext("2d");e instanceof ImageData?s.putImageData(e,0,0):s.drawImage(e,0,0,e.width,e.height),n=ao}return n.toDataURL(t)}static sRGBToLinear(e){if(typeof HTMLImageElement<"u"&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&e instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&e instanceof ImageBitmap){let t=Co("canvas");t.width=e.width,t.height=e.height;let n=t.getContext("2d");n.drawImage(e,0,0,e.width,e.height);let s=n.getImageData(0,0,e.width,e.height),r=s.data;for(let a=0;a<r.length;a++)r[a]=ir(r[a]/255)*255;return n.putImageData(s,0,0),t}else if(e.data){let t=e.data.slice(0);for(let n=0;n<t.length;n++)t instanceof Uint8Array||t instanceof Uint8ClampedArray?t[n]=Math.floor(ir(t[n]/255)*255):t[n]=ir(t[n]);return{data:t,width:e.width,height:e.height}}else return dt("ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),e}},Fb=0,Io=class{constructor(e=null){this.isTextureSource=!0,Object.defineProperty(this,"id",{value:Fb++}),this.uuid=Ds(),this.data=e,this.dataReady=!0,this.version=0}getSize(e){let t=this.data;return typeof HTMLVideoElement<"u"&&t instanceof HTMLVideoElement?e.set(t.videoWidth,t.videoHeight,0):typeof VideoFrame<"u"&&t instanceof VideoFrame?e.set(t.displayWidth,t.displayHeight,0):t!==null?e.set(t.width||0,t.height||0,t.depth||0):e.set(0,0,0),e}set needsUpdate(e){e===!0&&this.version++}toJSON(e){let t=e===void 0||typeof e=="string";if(!t&&e.images[this.uuid]!==void 0)return e.images[this.uuid];let n={uuid:this.uuid,url:""},s=this.data;if(s!==null){let r;if(Array.isArray(s)){r=[];for(let a=0,o=s.length;a<o;a++)s[a].isDataTexture?r.push(of(s[a].image)):r.push(of(s[a]))}else r=of(s);n.url=r}return t||(e.images[this.uuid]=n),n}};function of(i){return typeof HTMLImageElement<"u"&&i instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&i instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&i instanceof ImageBitmap?yh.getDataURL(i):i.data?{data:Array.from(i.data),width:i.width,height:i.height,type:i.data.constructor.name}:(dt("Texture: Unable to serialize Texture."),{})}var Nb=0,cf=new U,Xn=class i extends Es{constructor(e=i.DEFAULT_IMAGE,t=i.DEFAULT_MAPPING,n=Wn,s=Wn,r=Bt,a=kn,o=bn,c=li,l=i.DEFAULT_ANISOTROPY,h=qi){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:Nb++}),this.uuid=Ds(),this.name="",this.source=new Io(e),this.mipmaps=[],this.mapping=t,this.channel=0,this.wrapS=n,this.wrapT=s,this.magFilter=r,this.minFilter=a,this.anisotropy=l,this.format=o,this.internalFormat=null,this.type=c,this.offset=new ut(0,0),this.repeat=new ut(1,1),this.center=new ut(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new Mt,this.generateMipmaps=!0,this.mipmapsAutoUpdate=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=h,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(e&&e.depth&&e.depth>1),this.pmremVersion=0,this.isPMREMTexture=!1,this.normalized=!1}get width(){return this.source.getSize(cf).x}get height(){return this.source.getSize(cf).y}get depth(){return this.source.getSize(cf).z}get image(){return this.source.data}set image(e){this.source.data=e}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(e){return this.name=e.name,this.source=e.source,this.mipmaps=e.mipmaps.slice(0),this.mapping=e.mapping,this.channel=e.channel,this.wrapS=e.wrapS,this.wrapT=e.wrapT,this.magFilter=e.magFilter,this.minFilter=e.minFilter,this.anisotropy=e.anisotropy,this.format=e.format,this.internalFormat=e.internalFormat,this.type=e.type,this.normalized=e.normalized,this.offset.copy(e.offset),this.repeat.copy(e.repeat),this.center.copy(e.center),this.rotation=e.rotation,this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrix.copy(e.matrix),this.generateMipmaps=e.generateMipmaps,this.mipmapsAutoUpdate=e.mipmapsAutoUpdate,this.premultiplyAlpha=e.premultiplyAlpha,this.flipY=e.flipY,this.unpackAlignment=e.unpackAlignment,this.colorSpace=e.colorSpace,this.renderTarget=e.renderTarget,this.isRenderTargetTexture=e.isRenderTargetTexture,this.isPMREMTexture=e.isPMREMTexture,this.isArrayTexture=e.isArrayTexture,this.userData=JSON.parse(JSON.stringify(e.userData)),this.needsUpdate=!0,this}setValues(e){for(let t in e){let n=e[t];if(n===void 0){dt(`Texture.setValues(): parameter '${t}' has value of undefined.`);continue}let s=this[t];if(s===void 0){dt(`Texture.setValues(): property '${t}' does not exist.`);continue}s&&n&&s.isVector2&&n.isVector2||s&&n&&s.isVector3&&n.isVector3||s&&n&&s.isMatrix3&&n.isMatrix3?s.copy(n):this[t]=n}}toJSON(e){let t=e===void 0||typeof e=="string";if(!t&&e.textures[this.uuid]!==void 0)return e.textures[this.uuid];let n={metadata:{version:4.7,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(e).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,mipmapsAutoUpdate:this.mipmapsAutoUpdate,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),t||(e.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(e){if(this.mapping!==sd)return e;if(e.applyMatrix3(this.matrix),e.x<0||e.x>1)switch(this.wrapS){case qn:e.x=e.x-Math.floor(e.x);break;case Wn:e.x=e.x<0?0:1;break;case Ao:Math.abs(Math.floor(e.x)%2)===1?e.x=Math.ceil(e.x)-e.x:e.x=e.x-Math.floor(e.x);break}if(e.y<0||e.y>1)switch(this.wrapT){case qn:e.y=e.y-Math.floor(e.y);break;case Wn:e.y=e.y<0?0:1;break;case Ao:Math.abs(Math.floor(e.y)%2)===1?e.y=Math.ceil(e.y)-e.y:e.y=e.y-Math.floor(e.y);break}return this.flipY&&(e.y=1-e.y),e}set needsUpdate(e){e===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(e){e===!0&&this.pmremVersion++}};Xn.DEFAULT_IMAGE=null;Xn.DEFAULT_MAPPING=sd;Xn.DEFAULT_ANISOTROPY=1;var Pt=class{static{this.prototype.isVector4=!0}constructor(e=0,t=0,n=0,s=1){this.x=e,this.y=t,this.z=n,this.w=s}get width(){return this.z}set width(e){this.z=e}get height(){return this.w}set height(e){this.w=e}set(e,t,n,s){return this.x=e,this.y=t,this.z=n,this.w=s,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this.w=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setW(e){return this.w=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;case 3:this.w=t;break;default:throw new Error("THREE.Vector4: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("THREE.Vector4: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this.w=e.w!==void 0?e.w:1,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this.w+=e.w,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this.w+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this.w=e.w+t.w,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this.w+=e.w*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this.w-=e.w,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this.w-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this.w=e.w-t.w,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this.w*=e.w,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this.w*=e,this}applyMatrix4(e){let t=this.x,n=this.y,s=this.z,r=this.w,a=e.elements;return this.x=a[0]*t+a[4]*n+a[8]*s+a[12]*r,this.y=a[1]*t+a[5]*n+a[9]*s+a[13]*r,this.z=a[2]*t+a[6]*n+a[10]*s+a[14]*r,this.w=a[3]*t+a[7]*n+a[11]*s+a[15]*r,this}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this.w/=e.w,this}divideScalar(e){return this.multiplyScalar(1/e)}setAxisAngleFromQuaternion(e){this.w=2*Math.acos(e.w);let t=Math.sqrt(1-e.w*e.w);return t<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=e.x/t,this.y=e.y/t,this.z=e.z/t),this}setAxisAngleFromRotationMatrix(e){let t,n,s,r,c=e.elements,l=c[0],h=c[4],u=c[8],f=c[1],d=c[5],m=c[9],x=c[2],g=c[6],p=c[10];if(Math.abs(h-f)<.01&&Math.abs(u-x)<.01&&Math.abs(m-g)<.01){if(Math.abs(h+f)<.1&&Math.abs(u+x)<.1&&Math.abs(m+g)<.1&&Math.abs(l+d+p-3)<.1)return this.set(1,0,0,0),this;t=Math.PI;let y=(l+1)/2,_=(d+1)/2,S=(p+1)/2,T=(h+f)/4,v=(u+x)/4,w=(m+g)/4;return y>_&&y>S?y<.01?(n=0,s=.707106781,r=.707106781):(n=Math.sqrt(y),s=T/n,r=v/n):_>S?_<.01?(n=.707106781,s=0,r=.707106781):(s=Math.sqrt(_),n=T/s,r=w/s):S<.01?(n=.707106781,s=.707106781,r=0):(r=Math.sqrt(S),n=v/r,s=w/r),this.set(n,s,r,t),this}let b=Math.sqrt((g-m)*(g-m)+(u-x)*(u-x)+(f-h)*(f-h));return Math.abs(b)<.001&&(b=1),this.x=(g-m)/b,this.y=(u-x)/b,this.z=(f-h)/b,this.w=Math.acos((l+d+p-1)/2),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this.w=t[15],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this.w=Math.min(this.w,e.w),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this.w=Math.max(this.w,e.w),this}clamp(e,t){return this.x=Dt(this.x,e.x,t.x),this.y=Dt(this.y,e.y,t.y),this.z=Dt(this.z,e.z,t.z),this.w=Dt(this.w,e.w,t.w),this}clampScalar(e,t){return this.x=Dt(this.x,e,t),this.y=Dt(this.y,e,t),this.z=Dt(this.z,e,t),this.w=Dt(this.w,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(Dt(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z+this.w*e.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this.w+=(e.w-this.w)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this.w=e.w+(t.w-e.w)*n,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z&&e.w===this.w}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this.w=e[t+3],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e[t+3]=this.w,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this.w=e.getW(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}},Mh=class extends Es{constructor(e=1,t=1,n={}){super(),n=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:Bt,depthBuffer:!0,stencilBuffer:!1,resolveColorBuffer:!0,resolveDepthBuffer:!0,resolveStencilBuffer:!0,storeMultisampledColorBuffer:!0,storeMultisampledDepthBuffer:!0,storeMultisampledStencilBuffer:!0,depthTexture:null,samples:0,count:1,depth:1,multiview:!1,useArrayDepthTexture:!1},n),this.isRenderTarget=!0,this.width=e,this.height=t,this.depth=n.depth,this.scissor=new Pt(0,0,e,t),this.scissorTest=!1,this.viewport=new Pt(0,0,e,t),this.textures=[];let s=n.count;for(let r=0;r<s;r++)this.textures[r]=new Xn({width:e,height:t,depth:n.depth}),this.textures[r].isRenderTargetTexture=!0,this.textures[r].renderTarget=this;this._setTextureOptions(n),this.depthBuffer=n.depthBuffer,this.stencilBuffer=n.stencilBuffer,this.resolveColorBuffer=n.resolveColorBuffer,this.resolveDepthBuffer=n.resolveDepthBuffer,this.resolveStencilBuffer=n.resolveStencilBuffer,this.storeMultisampledColorBuffer=n.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=n.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=n.storeMultisampledStencilBuffer,this._depthTexture=null,this.depthTexture=n.depthTexture,this.samples=n.samples,this.multiview=n.multiview,this.useArrayDepthTexture=n.useArrayDepthTexture}_setTextureOptions(e={}){let t={minFilter:Bt,generateMipmaps:!1,flipY:!1,internalFormat:null};e.mapping!==void 0&&(t.mapping=e.mapping),e.wrapS!==void 0&&(t.wrapS=e.wrapS),e.wrapT!==void 0&&(t.wrapT=e.wrapT),e.wrapR!==void 0&&(t.wrapR=e.wrapR),e.magFilter!==void 0&&(t.magFilter=e.magFilter),e.minFilter!==void 0&&(t.minFilter=e.minFilter),e.format!==void 0&&(t.format=e.format),e.type!==void 0&&(t.type=e.type),e.anisotropy!==void 0&&(t.anisotropy=e.anisotropy),e.colorSpace!==void 0&&(t.colorSpace=e.colorSpace),e.flipY!==void 0&&(t.flipY=e.flipY),e.generateMipmaps!==void 0&&(t.generateMipmaps=e.generateMipmaps),e.mipmapsAutoUpdate!==void 0&&(t.mipmapsAutoUpdate=e.mipmapsAutoUpdate),e.internalFormat!==void 0&&(t.internalFormat=e.internalFormat);for(let n=0;n<this.textures.length;n++)this.textures[n].setValues(t)}get texture(){return this.textures[0]}set texture(e){this.textures[0]=e}set depthTexture(e){this._depthTexture!==null&&this._depthTexture.renderTarget===this&&(this._depthTexture.renderTarget=null),e!==null&&e.renderTarget===null&&(e.renderTarget=this),this._depthTexture=e}get depthTexture(){return this._depthTexture}setSize(e,t,n=1){if(this.width!==e||this.height!==t||this.depth!==n){this.width=e,this.height=t,this.depth=n;for(let s=0,r=this.textures.length;s<r;s++)this.textures[s].image.width=e,this.textures[s].image.height=t,this.textures[s].image.depth=n,this.textures[s].isData3DTexture!==!0&&(this.textures[s].isArrayTexture=this.textures[s].image.depth>1);this.dispose()}this.viewport.set(0,0,e,t),this.scissor.set(0,0,e,t)}clone(){return new this.constructor().copy(this)}copy(e){this.width=e.width,this.height=e.height,this.depth=e.depth,this.scissor.copy(e.scissor),this.scissorTest=e.scissorTest,this.viewport.copy(e.viewport),this.textures.length=0;for(let t=0,n=e.textures.length;t<n;t++){this.textures[t]=e.textures[t].clone(),this.textures[t].isRenderTargetTexture=!0,this.textures[t].renderTarget=this;let s=Object.assign({},e.textures[t].image);this.textures[t].source=new Io(s)}if(this.depthBuffer=e.depthBuffer,this.stencilBuffer=e.stencilBuffer,this.resolveColorBuffer=e.resolveColorBuffer,this.resolveDepthBuffer=e.resolveDepthBuffer,this.resolveStencilBuffer=e.resolveStencilBuffer,this.storeMultisampledColorBuffer=e.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=e.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=e.storeMultisampledStencilBuffer,e.depthTexture!==null)if(e.depthTexture.renderTarget===e){let t=e.depthTexture.clone();t.renderTarget=null,this.depthTexture=t}else this.depthTexture=e.depthTexture;else this.depthTexture=null;return this.samples=e.samples,this.multiview=e.multiview,this.useArrayDepthTexture=e.useArrayDepthTexture,this}dispose(){this.dispatchEvent({type:"dispose"})}},rn=class extends Mh{constructor(e=1,t=1,n={}){super(e,t,n),this.isWebGLRenderTarget=!0}},xa=class extends Xn{constructor(e=null,t=1,n=1,s=1){super(null),this.isDataArrayTexture=!0,this.image={data:e,width:t,height:n,depth:s},this.magFilter=nn,this.minFilter=nn,this.wrapR=Wn,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}copy(e){return super.copy(e),this.wrapR=e.wrapR,this}addLayerUpdate(e){this.layerUpdates.add(e)}clearLayerUpdates(){this.layerUpdates.clear()}};var Br=class extends Xn{constructor(e=null,t=1,n=1,s=1){super(null),this.isData3DTexture=!0,this.image={data:e,width:t,height:n,depth:s},this.magFilter=nn,this.minFilter=nn,this.wrapR=Wn,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}copy(e){return super.copy(e),this.wrapR=e.wrapR,this}};var $e=class i{static{this.prototype.isMatrix4=!0}constructor(e,t,n,s,r,a,o,c,l,h,u,f,d,m,x,g){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],e!==void 0&&this.set(e,t,n,s,r,a,o,c,l,h,u,f,d,m,x,g)}set(e,t,n,s,r,a,o,c,l,h,u,f,d,m,x,g){let p=this.elements;return p[0]=e,p[4]=t,p[8]=n,p[12]=s,p[1]=r,p[5]=a,p[9]=o,p[13]=c,p[2]=l,p[6]=h,p[10]=u,p[14]=f,p[3]=d,p[7]=m,p[11]=x,p[15]=g,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new i().fromArray(this.elements)}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],t[9]=n[9],t[10]=n[10],t[11]=n[11],t[12]=n[12],t[13]=n[13],t[14]=n[14],t[15]=n[15],this}copyPosition(e){let t=this.elements,n=e.elements;return t[12]=n[12],t[13]=n[13],t[14]=n[14],this}setFromMatrix3(e){let t=e.elements;return this.set(t[0],t[3],t[6],0,t[1],t[4],t[7],0,t[2],t[5],t[8],0,0,0,0,1),this}extractBasis(e,t,n){return this.determinantAffine()===0?(e.set(1,0,0),t.set(0,1,0),n.set(0,0,1),this):(e.setFromMatrixColumn(this,0),t.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this)}makeBasis(e,t,n){return this.set(e.x,t.x,n.x,0,e.y,t.y,n.y,0,e.z,t.z,n.z,0,0,0,0,1),this}extractRotation(e){if(e.determinantAffine()===0)return this.identity();let t=this.elements,n=e.elements,s=1/oo.setFromMatrixColumn(e,0).length(),r=1/oo.setFromMatrixColumn(e,1).length(),a=1/oo.setFromMatrixColumn(e,2).length();return t[0]=n[0]*s,t[1]=n[1]*s,t[2]=n[2]*s,t[3]=0,t[4]=n[4]*r,t[5]=n[5]*r,t[6]=n[6]*r,t[7]=0,t[8]=n[8]*a,t[9]=n[9]*a,t[10]=n[10]*a,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromEuler(e){let t=this.elements,n=e.x,s=e.y,r=e.z,a=Math.cos(n),o=Math.sin(n),c=Math.cos(s),l=Math.sin(s),h=Math.cos(r),u=Math.sin(r);if(e.order==="XYZ"){let f=a*h,d=a*u,m=o*h,x=o*u;t[0]=c*h,t[4]=-c*u,t[8]=l,t[1]=d+m*l,t[5]=f-x*l,t[9]=-o*c,t[2]=x-f*l,t[6]=m+d*l,t[10]=a*c}else if(e.order==="YXZ"){let f=c*h,d=c*u,m=l*h,x=l*u;t[0]=f+x*o,t[4]=m*o-d,t[8]=a*l,t[1]=a*u,t[5]=a*h,t[9]=-o,t[2]=d*o-m,t[6]=x+f*o,t[10]=a*c}else if(e.order==="ZXY"){let f=c*h,d=c*u,m=l*h,x=l*u;t[0]=f-x*o,t[4]=-a*u,t[8]=m+d*o,t[1]=d+m*o,t[5]=a*h,t[9]=x-f*o,t[2]=-a*l,t[6]=o,t[10]=a*c}else if(e.order==="ZYX"){let f=a*h,d=a*u,m=o*h,x=o*u;t[0]=c*h,t[4]=m*l-d,t[8]=f*l+x,t[1]=c*u,t[5]=x*l+f,t[9]=d*l-m,t[2]=-l,t[6]=o*c,t[10]=a*c}else if(e.order==="YZX"){let f=a*c,d=a*l,m=o*c,x=o*l;t[0]=c*h,t[4]=x-f*u,t[8]=m*u+d,t[1]=u,t[5]=a*h,t[9]=-o*h,t[2]=-l*h,t[6]=d*u+m,t[10]=f-x*u}else if(e.order==="XZY"){let f=a*c,d=a*l,m=o*c,x=o*l;t[0]=c*h,t[4]=-u,t[8]=l*h,t[1]=f*u+x,t[5]=a*h,t[9]=d*u-m,t[2]=m*u-d,t[6]=o*h,t[10]=x*u+f}return t[3]=0,t[7]=0,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromQuaternion(e){return this.compose(Ub,e,Ob)}lookAt(e,t,n){let s=this.elements;return zi.subVectors(e,t),zi.lengthSq()===0&&(zi.z=1),zi.normalize(),Dr.crossVectors(n,zi),Dr.lengthSq()===0&&(Math.abs(n.z)===1?zi.x+=1e-4:zi.z+=1e-4,zi.normalize(),Dr.crossVectors(n,zi)),Dr.normalize(),Bl.crossVectors(zi,Dr),s[0]=Dr.x,s[4]=Bl.x,s[8]=zi.x,s[1]=Dr.y,s[5]=Bl.y,s[9]=zi.y,s[2]=Dr.z,s[6]=Bl.z,s[10]=zi.z,this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,s=t.elements,r=this.elements,a=n[0],o=n[4],c=n[8],l=n[12],h=n[1],u=n[5],f=n[9],d=n[13],m=n[2],x=n[6],g=n[10],p=n[14],b=n[3],y=n[7],_=n[11],S=n[15],T=s[0],v=s[4],w=s[8],F=s[12],P=s[1],O=s[5],k=s[9],Y=s[13],L=s[2],H=s[6],Q=s[10],Z=s[14],ye=s[3],q=s[7],ae=s[11],be=s[15];return r[0]=a*T+o*P+c*L+l*ye,r[4]=a*v+o*O+c*H+l*q,r[8]=a*w+o*k+c*Q+l*ae,r[12]=a*F+o*Y+c*Z+l*be,r[1]=h*T+u*P+f*L+d*ye,r[5]=h*v+u*O+f*H+d*q,r[9]=h*w+u*k+f*Q+d*ae,r[13]=h*F+u*Y+f*Z+d*be,r[2]=m*T+x*P+g*L+p*ye,r[6]=m*v+x*O+g*H+p*q,r[10]=m*w+x*k+g*Q+p*ae,r[14]=m*F+x*Y+g*Z+p*be,r[3]=b*T+y*P+_*L+S*ye,r[7]=b*v+y*O+_*H+S*q,r[11]=b*w+y*k+_*Q+S*ae,r[15]=b*F+y*Y+_*Z+S*be,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[4]*=e,t[8]*=e,t[12]*=e,t[1]*=e,t[5]*=e,t[9]*=e,t[13]*=e,t[2]*=e,t[6]*=e,t[10]*=e,t[14]*=e,t[3]*=e,t[7]*=e,t[11]*=e,t[15]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[4],s=e[8],r=e[12],a=e[1],o=e[5],c=e[9],l=e[13],h=e[2],u=e[6],f=e[10],d=e[14],m=e[3],x=e[7],g=e[11],p=e[15],b=c*d-l*f,y=o*d-l*u,_=o*f-c*u,S=a*d-l*h,T=a*f-c*h,v=a*u-o*h;return t*(x*b-g*y+p*_)-n*(m*b-g*S+p*T)+s*(m*y-x*S+p*v)-r*(m*_-x*T+g*v)}determinantAffine(){let e=this.elements,t=e[0],n=e[4],s=e[8],r=e[1],a=e[5],o=e[9],c=e[2],l=e[6],h=e[10];return t*(a*h-o*l)-n*(r*h-o*c)+s*(r*l-a*c)}transpose(){let e=this.elements,t;return t=e[1],e[1]=e[4],e[4]=t,t=e[2],e[2]=e[8],e[8]=t,t=e[6],e[6]=e[9],e[9]=t,t=e[3],e[3]=e[12],e[12]=t,t=e[7],e[7]=e[13],e[13]=t,t=e[11],e[11]=e[14],e[14]=t,this}setPosition(e,t,n){let s=this.elements;return e.isVector3?(s[12]=e.x,s[13]=e.y,s[14]=e.z):(s[12]=e,s[13]=t,s[14]=n),this}invert(){let e=this.elements,t=e[0],n=e[1],s=e[2],r=e[3],a=e[4],o=e[5],c=e[6],l=e[7],h=e[8],u=e[9],f=e[10],d=e[11],m=e[12],x=e[13],g=e[14],p=e[15],b=t*o-n*a,y=t*c-s*a,_=t*l-r*a,S=n*c-s*o,T=n*l-r*o,v=s*l-r*c,w=h*x-u*m,F=h*g-f*m,P=h*p-d*m,O=u*g-f*x,k=u*p-d*x,Y=f*p-d*g,L=b*Y-y*k+_*O+S*P-T*F+v*w;if(L===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let H=1/L;return e[0]=(o*Y-c*k+l*O)*H,e[1]=(s*k-n*Y-r*O)*H,e[2]=(x*v-g*T+p*S)*H,e[3]=(f*T-u*v-d*S)*H,e[4]=(c*P-a*Y-l*F)*H,e[5]=(t*Y-s*P+r*F)*H,e[6]=(g*_-m*v-p*y)*H,e[7]=(h*v-f*_+d*y)*H,e[8]=(a*k-o*P+l*w)*H,e[9]=(n*P-t*k-r*w)*H,e[10]=(m*T-x*_+p*b)*H,e[11]=(u*_-h*T-d*b)*H,e[12]=(o*F-a*O-c*w)*H,e[13]=(t*O-n*F+s*w)*H,e[14]=(x*y-m*S-g*b)*H,e[15]=(h*S-u*y+f*b)*H,this}scale(e){let t=this.elements,n=e.x,s=e.y,r=e.z;return t[0]*=n,t[4]*=s,t[8]*=r,t[1]*=n,t[5]*=s,t[9]*=r,t[2]*=n,t[6]*=s,t[10]*=r,t[3]*=n,t[7]*=s,t[11]*=r,this}getMaxScaleOnAxis(){let e=this.elements,t=e[0]*e[0]+e[1]*e[1]+e[2]*e[2],n=e[4]*e[4]+e[5]*e[5]+e[6]*e[6],s=e[8]*e[8]+e[9]*e[9]+e[10]*e[10];return Math.sqrt(Math.max(t,n,s))}makeTranslation(e,t,n){return e.isVector3?this.set(1,0,0,e.x,0,1,0,e.y,0,0,1,e.z,0,0,0,1):this.set(1,0,0,e,0,1,0,t,0,0,1,n,0,0,0,1),this}makeRotationX(e){let t=Math.cos(e),n=Math.sin(e);return this.set(1,0,0,0,0,t,-n,0,0,n,t,0,0,0,0,1),this}makeRotationY(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,0,n,0,0,1,0,0,-n,0,t,0,0,0,0,1),this}makeRotationZ(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,0,n,t,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(e,t){let n=Math.cos(t),s=Math.sin(t),r=1-n,a=e.x,o=e.y,c=e.z,l=r*a,h=r*o;return this.set(l*a+n,l*o-s*c,l*c+s*o,0,l*o+s*c,h*o+n,h*c-s*a,0,l*c-s*o,h*c+s*a,r*c*c+n,0,0,0,0,1),this}makeScale(e,t,n){return this.set(e,0,0,0,0,t,0,0,0,0,n,0,0,0,0,1),this}makeShear(e,t,n,s,r,a){return this.set(1,n,r,0,e,1,a,0,t,s,1,0,0,0,0,1),this}compose(e,t,n){let s=this.elements,r=t._x,a=t._y,o=t._z,c=t._w,l=r+r,h=a+a,u=o+o,f=r*l,d=r*h,m=r*u,x=a*h,g=a*u,p=o*u,b=c*l,y=c*h,_=c*u,S=n.x,T=n.y,v=n.z;return s[0]=(1-(x+p))*S,s[1]=(d+_)*S,s[2]=(m-y)*S,s[3]=0,s[4]=(d-_)*T,s[5]=(1-(f+p))*T,s[6]=(g+b)*T,s[7]=0,s[8]=(m+y)*v,s[9]=(g-b)*v,s[10]=(1-(f+x))*v,s[11]=0,s[12]=e.x,s[13]=e.y,s[14]=e.z,s[15]=1,this}decompose(e,t,n){let s=this.elements;e.x=s[12],e.y=s[13],e.z=s[14];let r=this.determinantAffine();if(r===0)return n.set(1,1,1),t.identity(),this;let a=oo.set(s[0],s[1],s[2]).length(),o=oo.set(s[4],s[5],s[6]).length(),c=oo.set(s[8],s[9],s[10]).length();r<0&&(a=-a),os.copy(this);let l=1/a,h=1/o,u=1/c;return os.elements[0]*=l,os.elements[1]*=l,os.elements[2]*=l,os.elements[4]*=h,os.elements[5]*=h,os.elements[6]*=h,os.elements[8]*=u,os.elements[9]*=u,os.elements[10]*=u,t.setFromRotationMatrix(os),n.x=a,n.y=o,n.z=c,this}makePerspective(e,t,n,s,r,a,o=Zi,c=!1){let l=this.elements,h=2*r/(t-e),u=2*r/(n-s),f=(t+e)/(t-e),d=(n+s)/(n-s),m,x;if(c)m=r/(a-r),x=a*r/(a-r);else if(o===Zi)m=-(a+r)/(a-r),x=-2*a*r/(a-r);else if(o===Ro)m=-a/(a-r),x=-a*r/(a-r);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+o);return l[0]=h,l[4]=0,l[8]=f,l[12]=0,l[1]=0,l[5]=u,l[9]=d,l[13]=0,l[2]=0,l[6]=0,l[10]=m,l[14]=x,l[3]=0,l[7]=0,l[11]=-1,l[15]=0,this}makeOrthographic(e,t,n,s,r,a,o=Zi,c=!1){let l=this.elements,h=2/(t-e),u=2/(n-s),f=-(t+e)/(t-e),d=-(n+s)/(n-s),m,x;if(c)m=1/(a-r),x=a/(a-r);else if(o===Zi)m=-2/(a-r),x=-(a+r)/(a-r);else if(o===Ro)m=-1/(a-r),x=-r/(a-r);else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+o);return l[0]=h,l[4]=0,l[8]=0,l[12]=f,l[1]=0,l[5]=u,l[9]=0,l[13]=d,l[2]=0,l[6]=0,l[10]=m,l[14]=x,l[3]=0,l[7]=0,l[11]=0,l[15]=1,this}equals(e){let t=this.elements,n=e.elements;for(let s=0;s<16;s++)if(t[s]!==n[s])return!1;return!0}fromArray(e,t=0){for(let n=0;n<16;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e[t+9]=n[9],e[t+10]=n[10],e[t+11]=n[11],e[t+12]=n[12],e[t+13]=n[13],e[t+14]=n[14],e[t+15]=n[15],e}},oo=new U,os=new $e,Ub=new U(0,0,0),Ob=new U(1,1,1),Dr=new U,Bl=new U,zi=new U,lp=new $e,hp=new sn,Vi=class i{constructor(e=0,t=0,n=0,s=i.DEFAULT_ORDER){this.isEuler=!0,this._x=e,this._y=t,this._z=n,this._order=s}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get order(){return this._order}set order(e){this._order=e,this._onChangeCallback()}set(e,t,n,s=this._order){return this._x=e,this._y=t,this._z=n,this._order=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(e){return this._x=e._x,this._y=e._y,this._z=e._z,this._order=e._order,this._onChangeCallback(),this}setFromRotationMatrix(e,t=this._order,n=!0){let s=e.elements,r=s[0],a=s[4],o=s[8],c=s[1],l=s[5],h=s[9],u=s[2],f=s[6],d=s[10];switch(t){case"XYZ":this._y=Math.asin(Dt(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(-h,d),this._z=Math.atan2(-a,r)):(this._x=Math.atan2(f,l),this._z=0);break;case"YXZ":this._x=Math.asin(-Dt(h,-1,1)),Math.abs(h)<.9999999?(this._y=Math.atan2(o,d),this._z=Math.atan2(c,l)):(this._y=Math.atan2(-u,r),this._z=0);break;case"ZXY":this._x=Math.asin(Dt(f,-1,1)),Math.abs(f)<.9999999?(this._y=Math.atan2(-u,d),this._z=Math.atan2(-a,l)):(this._y=0,this._z=Math.atan2(c,r));break;case"ZYX":this._y=Math.asin(-Dt(u,-1,1)),Math.abs(u)<.9999999?(this._x=Math.atan2(f,d),this._z=Math.atan2(c,r)):(this._x=0,this._z=Math.atan2(-a,l));break;case"YZX":this._z=Math.asin(Dt(c,-1,1)),Math.abs(c)<.9999999?(this._x=Math.atan2(-h,l),this._y=Math.atan2(-u,r)):(this._x=0,this._y=Math.atan2(o,d));break;case"XZY":this._z=Math.asin(-Dt(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(f,l),this._y=Math.atan2(o,r)):(this._x=Math.atan2(-h,d),this._y=0);break;default:dt("Euler: .setFromRotationMatrix() encountered an unknown order: "+t)}return this._order=t,n===!0&&this._onChangeCallback(),this}setFromQuaternion(e,t,n){return lp.makeRotationFromQuaternion(e),this.setFromRotationMatrix(lp,t,n)}setFromVector3(e,t=this._order){return this.set(e.x,e.y,e.z,t)}reorder(e){return hp.setFromEuler(this),this.setFromQuaternion(hp,e)}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._order===this._order}fromArray(e){return this._x=e[0],this._y=e[1],this._z=e[2],e[3]!==void 0&&(this._order=e[3]),this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._order,e}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};Vi.DEFAULT_ORDER="XYZ";var Ic=class{constructor(){this.mask=1}set(e){this.mask=(1<<e|0)>>>0}enable(e){this.mask|=1<<e|0}enableAll(){this.mask=-1}toggle(e){this.mask^=1<<e|0}disable(e){this.mask&=~(1<<e|0)}disableAll(){this.mask=0}test(e){return(this.mask&e.mask)!==0}isEnabled(e){return(this.mask&(1<<e|0))!==0}},Bb=0,up=new U,co=new sn,Js=new $e,kl=new U,mc=new U,kb=new U,zb=new sn,fp=new U(1,0,0),dp=new U(0,1,0),pp=new U(0,0,1),mp={type:"added"},Hb={type:"removed"},lo={type:"childadded",child:null},lf={type:"childremoved",child:null},gn=class i extends Es{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:Bb++}),this.uuid=Ds(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=i.DEFAULT_UP.clone();let e=new U,t=new Vi,n=new sn,s=new U(1,1,1);function r(){n.setFromEuler(t,!1)}function a(){t.setFromQuaternion(n,void 0,!1)}t._onChange(r),n._onChange(a),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:e},rotation:{configurable:!0,enumerable:!0,value:t},quaternion:{configurable:!0,enumerable:!0,value:n},scale:{configurable:!0,enumerable:!0,value:s},modelViewMatrix:{value:new $e},normalMatrix:{value:new Mt}}),this.matrix=new $e,this.matrixWorld=new $e,this.matrixAutoUpdate=i.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=i.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new Ic,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(e){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(e),this.matrix.decompose(this.position,this.quaternion,this.scale),this.pivot!==null&&this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot)}applyQuaternion(e){return this.quaternion.premultiply(e),this}setRotationFromAxisAngle(e,t){this.quaternion.setFromAxisAngle(e,t)}setRotationFromEuler(e){this.quaternion.setFromEuler(e,!0)}setRotationFromMatrix(e){this.quaternion.setFromRotationMatrix(e)}setRotationFromQuaternion(e){this.quaternion.copy(e)}rotateOnAxis(e,t){return co.setFromAxisAngle(e,t),this.quaternion.multiply(co),this}rotateOnWorldAxis(e,t){return co.setFromAxisAngle(e,t),this.quaternion.premultiply(co),this}rotateX(e){return this.rotateOnAxis(fp,e)}rotateY(e){return this.rotateOnAxis(dp,e)}rotateZ(e){return this.rotateOnAxis(pp,e)}translateOnAxis(e,t){return up.copy(e).applyQuaternion(this.quaternion),this.position.add(up.multiplyScalar(t)),this}translateX(e){return this.translateOnAxis(fp,e)}translateY(e){return this.translateOnAxis(dp,e)}translateZ(e){return this.translateOnAxis(pp,e)}localToWorld(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(this.matrixWorld)}worldToLocal(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(Js.copy(this.matrixWorld).invert())}lookAt(e,t,n){e.isVector3?kl.copy(e):kl.set(e,t,n);let s=this.parent;this.updateWorldMatrix(!0,!1),mc.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?Js.lookAt(mc,kl,this.up):Js.lookAt(kl,mc,this.up),this.quaternion.setFromRotationMatrix(Js),s&&(Js.extractRotation(s.matrixWorld),co.setFromRotationMatrix(Js),this.quaternion.premultiply(co.invert()))}add(e){if(arguments.length>1){for(let t=0;t<arguments.length;t++)this.add(arguments[t]);return this}return e===this?(wt("Object3D.add: object can't be added as a child of itself.",e),this):(e&&e.isObject3D?(e.removeFromParent(),e.parent=this,this.children.push(e),e.dispatchEvent(mp),lo.child=e,this.dispatchEvent(lo),lo.child=null):wt("Object3D.add: object not an instance of THREE.Object3D.",e),this)}remove(e){if(arguments.length>1){for(let n=0;n<arguments.length;n++)this.remove(arguments[n]);return this}let t=this.children.indexOf(e);return t!==-1&&(e.parent=null,this.children.splice(t,1),e.dispatchEvent(Hb),lf.child=e,this.dispatchEvent(lf),lf.child=null),this}removeFromParent(){let e=this.parent;return e!==null&&e.remove(this),this}clear(){return this.remove(...this.children)}attach(e){return this.updateWorldMatrix(!0,!1),Js.copy(this.matrixWorld).invert(),e.parent!==null&&(e.parent.updateWorldMatrix(!0,!1),Js.multiply(e.parent.matrixWorld)),e.applyMatrix4(Js),e.removeFromParent(),e.parent=this,this.children.push(e),e.updateWorldMatrix(!1,!0),e.dispatchEvent(mp),lo.child=e,this.dispatchEvent(lo),lo.child=null,this}getObjectById(e){return this.getObjectByProperty("id",e)}getObjectByName(e){return this.getObjectByProperty("name",e)}getObjectByProperty(e,t){if(this[e]===t)return this;for(let n=0,s=this.children.length;n<s;n++){let a=this.children[n].getObjectByProperty(e,t);if(a!==void 0)return a}}getObjectsByProperty(e,t,n=[]){this[e]===t&&n.push(this);let s=this.children;for(let r=0,a=s.length;r<a;r++)s[r].getObjectsByProperty(e,t,n);return n}getWorldPosition(e){return this.updateWorldMatrix(!0,!1),e.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(mc,e,kb),e}getWorldScale(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(mc,zb,e),e}getWorldDirection(e){this.updateWorldMatrix(!0,!1);let t=this.matrixWorld.elements;return e.set(t[8],t[9],t[10]).normalize()}raycast(){}intersectsFrustum(){return!0}traverse(e){e(this);let t=this.children;for(let n=0,s=t.length;n<s;n++)t[n].traverse(e)}traverseVisible(e){if(this.visible===!1)return;e(this);let t=this.children;for(let n=0,s=t.length;n<s;n++)t[n].traverseVisible(e)}traverseAncestors(e){let t=this.parent;t!==null&&(e(t),t.traverseAncestors(e))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);let e=this.pivot;if(e!==null){let t=e.x,n=e.y,s=e.z,r=this.matrix.elements;r[12]+=t-r[0]*t-r[4]*n-r[8]*s,r[13]+=n-r[1]*t-r[5]*n-r[9]*s,r[14]+=s-r[2]*t-r[6]*n-r[10]*s}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(e){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||e)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,e=!0);let t=this.children;for(let n=0,s=t.length;n<s;n++)t[n].updateMatrixWorld(e)}updateWorldMatrix(e,t,n=!1){let s=this.parent;if(e===!0&&s!==null&&s.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||n)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,n=!0),t===!0){let r=this.children;for(let a=0,o=r.length;a<o;a++)r[a].updateWorldMatrix(!1,!0,n)}}toJSON(e){let t=e===void 0||typeof e=="string",n={};t&&(e={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.7,type:"Object",generator:"Object3D.toJSON"});let s={};s.uuid=this.uuid,s.type=this.type,s.name=this.name,s.castShadow=this.castShadow,s.receiveShadow=this.receiveShadow,s.visible=this.visible,s.frustumCulled=this.frustumCulled,s.renderOrder=this.renderOrder,s.static=this.static,s.matrixAutoUpdate=this.matrixAutoUpdate,Object.keys(this.userData).length>0&&(s.userData=this.userData),s.layers=this.layers.mask,s.matrix=this.matrix.toArray(),s.up=this.up.toArray(),this.pivot!==null&&(s.pivot=this.pivot.toArray()),this.morphTargetDictionary!==void 0&&(s.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(s.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isInstancedMesh&&(s.type="InstancedMesh",s.count=this.count,s.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(s.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(s.type="BatchedMesh",s.perObjectFrustumCulled=this.perObjectFrustumCulled,s.sortObjects=this.sortObjects,s.drawRanges=this._drawRanges,s.reservedRanges=this._reservedRanges,s.geometryInfo=this._geometryInfo.map(o=>({...o,boundingBox:o.boundingBox?o.boundingBox.toJSON():void 0,boundingSphere:o.boundingSphere?o.boundingSphere.toJSON():void 0})),s.instanceInfo=this._instanceInfo.map(o=>({...o})),s.availableInstanceIds=this._availableInstanceIds.slice(),s.availableGeometryIds=this._availableGeometryIds.slice(),s.nextIndexStart=this._nextIndexStart,s.nextVertexStart=this._nextVertexStart,s.geometryCount=this._geometryCount,s.maxInstanceCount=this._maxInstanceCount,s.maxVertexCount=this._maxVertexCount,s.maxIndexCount=this._maxIndexCount,s.geometryInitialized=this._geometryInitialized,s.matricesTexture=this._matricesTexture.toJSON(e),s.indirectTexture=this._indirectTexture.toJSON(e),this._colorsTexture!==null&&(s.colorsTexture=this._colorsTexture.toJSON(e)),this.boundingSphere!==null&&(s.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(s.boundingBox=this.boundingBox.toJSON()));function r(o,c){return o[c.uuid]===void 0&&(o[c.uuid]=c.toJSON(e)),c.uuid}if(this.isScene)this.background&&(this.background.isColor?s.background=this.background.toJSON():this.background.isTexture&&(s.background=this.background.toJSON(e).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(s.environment=this.environment.toJSON(e).uuid);else if(this.isMesh||this.isLine||this.isPoints){s.geometry=r(e.geometries,this.geometry);let o=this.geometry.parameters;if(o!==void 0&&o.shapes!==void 0){let c=o.shapes;if(Array.isArray(c))for(let l=0,h=c.length;l<h;l++){let u=c[l];r(e.shapes,u)}else r(e.shapes,c)}}if(this.isSkinnedMesh&&(s.bindMode=this.bindMode,s.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(r(e.skeletons,this.skeleton),s.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){let o=[];for(let c=0,l=this.material.length;c<l;c++)o.push(r(e.materials,this.material[c]));s.material=o}else s.material=r(e.materials,this.material);if(this.children.length>0){s.children=[];for(let o=0;o<this.children.length;o++)s.children.push(this.children[o].toJSON(e).object)}if(this.animations.length>0){s.animations=[];for(let o=0;o<this.animations.length;o++){let c=this.animations[o];s.animations.push(r(e.animations,c))}}if(t){let o=a(e.geometries),c=a(e.materials),l=a(e.textures),h=a(e.images),u=a(e.shapes),f=a(e.skeletons),d=a(e.animations),m=a(e.nodes);o.length>0&&(n.geometries=o),c.length>0&&(n.materials=c),l.length>0&&(n.textures=l),h.length>0&&(n.images=h),u.length>0&&(n.shapes=u),f.length>0&&(n.skeletons=f),d.length>0&&(n.animations=d),m.length>0&&(n.nodes=m)}return n.object=s,n;function a(o){let c=[];for(let l in o){let h=o[l];delete h.metadata,c.push(h)}return c}}clone(e){return new this.constructor().copy(this,e)}copy(e,t=!0){if(this.name=e.name,this.up.copy(e.up),this.position.copy(e.position),this.rotation.order=e.rotation.order,this.quaternion.copy(e.quaternion),this.scale.copy(e.scale),this.pivot=e.pivot!==null?e.pivot.clone():null,this.matrix.copy(e.matrix),this.matrixWorld.copy(e.matrixWorld),this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrixWorldAutoUpdate=e.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=e.matrixWorldNeedsUpdate,this.layers.mask=e.layers.mask,this.visible=e.visible,this.castShadow=e.castShadow,this.receiveShadow=e.receiveShadow,this.frustumCulled=e.frustumCulled,this.renderOrder=e.renderOrder,this.static=e.static,this.animations=e.animations.slice(),this.userData=JSON.parse(JSON.stringify(e.userData)),t===!0)for(let n=0;n<e.children.length;n++){let s=e.children[n];this.add(s.clone())}return this}dispose(){this.dispatchEvent({type:"dispose"})}};gn.DEFAULT_UP=new U(0,1,0);gn.DEFAULT_MATRIX_AUTO_UPDATE=!0;gn.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;var un=class extends gn{constructor(){super(),this.isGroup=!0,this.type="Group"}},Gb={type:"move"},Do=class{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new un,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new un,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new U,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new U),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new un,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new U,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new U,this._grip.eventsEnabled=!1),this._grip}dispatchEvent(e){return this._targetRay!==null&&this._targetRay.dispatchEvent(e),this._grip!==null&&this._grip.dispatchEvent(e),this._hand!==null&&this._hand.dispatchEvent(e),this}connect(e){if(e&&e.hand){let t=this._hand;if(t)for(let n of e.hand.values())this._getHandJoint(t,n)}return this.dispatchEvent({type:"connected",data:e}),this}disconnect(e){return this.dispatchEvent({type:"disconnected",data:e}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(e,t,n){let s=null,r=null,a=null,o=this._targetRay,c=this._grip,l=this._hand;if(e&&t.session.visibilityState!=="visible-blurred"){if(l&&e.hand){a=!0;for(let x of e.hand.values()){let g=t.getJointPose(x,n),p=this._getHandJoint(l,x);g!==null&&(p.matrix.fromArray(g.transform.matrix),p.matrix.decompose(p.position,p.quaternion,p.scale),p.matrixWorldNeedsUpdate=!0,p.jointRadius=g.radius),p.visible=g!==null}let h=l.joints["index-finger-tip"],u=l.joints["thumb-tip"],f=h.position.distanceTo(u.position),d=.02,m=.005;l.inputState.pinching&&f>d+m?(l.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:e.handedness,target:this})):!l.inputState.pinching&&f<=d-m&&(l.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:e.handedness,target:this}))}else c!==null&&e.gripSpace&&(r=t.getPose(e.gripSpace,n),r!==null&&(c.matrix.fromArray(r.transform.matrix),c.matrix.decompose(c.position,c.quaternion,c.scale),c.matrixWorldNeedsUpdate=!0,r.linearVelocity?(c.hasLinearVelocity=!0,c.linearVelocity.copy(r.linearVelocity)):c.hasLinearVelocity=!1,r.angularVelocity?(c.hasAngularVelocity=!0,c.angularVelocity.copy(r.angularVelocity)):c.hasAngularVelocity=!1,c.eventsEnabled&&c.dispatchEvent({type:"gripUpdated",data:e,target:this})));o!==null&&(s=t.getPose(e.targetRaySpace,n),s===null&&r!==null&&(s=r),s!==null&&(o.matrix.fromArray(s.transform.matrix),o.matrix.decompose(o.position,o.quaternion,o.scale),o.matrixWorldNeedsUpdate=!0,s.linearVelocity?(o.hasLinearVelocity=!0,o.linearVelocity.copy(s.linearVelocity)):o.hasLinearVelocity=!1,s.angularVelocity?(o.hasAngularVelocity=!0,o.angularVelocity.copy(s.angularVelocity)):o.hasAngularVelocity=!1,this.dispatchEvent(Gb)))}return o!==null&&(o.visible=s!==null),c!==null&&(c.visible=r!==null),l!==null&&(l.visible=a!==null),this}_getHandJoint(e,t){if(e.joints[t.jointName]===void 0){let n=new un;n.matrixAutoUpdate=!1,n.visible=!1,e.joints[t.jointName]=n,e.add(n)}return e.joints[t.jointName]}},Im={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},Lr={h:0,s:0,l:0},zl={h:0,s:0,l:0};function hf(i,e,t){return t<0&&(t+=1),t>1&&(t-=1),t<1/6?i+(e-i)*6*t:t<1/2?e:t<2/3?i+(e-i)*6*(2/3-t):i}var at=class{constructor(e,t,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(e,t,n)}set(e,t,n){if(t===void 0&&n===void 0){let s=e;s&&s.isColor?this.copy(s):typeof s=="number"?this.setHex(s):typeof s=="string"&&this.setStyle(s)}else this.setRGB(e,t,n);return this}setScalar(e){return this.r=e,this.g=e,this.b=e,this}setHex(e,t=tn){return e=Math.floor(e),this.r=(e>>16&255)/255,this.g=(e>>8&255)/255,this.b=(e&255)/255,It.colorSpaceToWorking(this,t),this}setRGB(e,t,n,s=It.workingColorSpace){return this.r=e,this.g=t,this.b=n,It.colorSpaceToWorking(this,s),this}setHSL(e,t,n,s=It.workingColorSpace){if(e=gd(e,1),t=Dt(t,0,1),n=Dt(n,0,1),t===0)this.r=this.g=this.b=n;else{let r=n<=.5?n*(1+t):n+t-n*t,a=2*n-r;this.r=hf(a,r,e+1/3),this.g=hf(a,r,e),this.b=hf(a,r,e-1/3)}return It.colorSpaceToWorking(this,s),this}setStyle(e,t=tn){function n(r){r!==void 0&&parseFloat(r)<1&&dt("Color: Alpha component of "+e+" will be ignored.")}let s;if(s=/^(\w+)\(([^\)]*)\)/.exec(e)){let r,a=s[1],o=s[2];switch(a){case"rgb":case"rgba":if(r=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(r[4]),this.setRGB(Math.min(255,parseInt(r[1],10))/255,Math.min(255,parseInt(r[2],10))/255,Math.min(255,parseInt(r[3],10))/255,t);if(r=/^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(r[4]),this.setRGB(Math.min(100,parseFloat(r[1]))/100,Math.min(100,parseFloat(r[2]))/100,Math.min(100,parseFloat(r[3]))/100,t);break;case"hsl":case"hsla":if(r=/^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(r[4]),this.setHSL(parseFloat(r[1])/360,parseFloat(r[2])/100,parseFloat(r[3])/100,t);break;default:dt("Color: Unknown color model "+e)}}else if(s=/^\#([A-Fa-f\d]+)$/.exec(e)){let r=s[1],a=r.length;if(a===3)return this.setRGB(parseInt(r.charAt(0),16)/15,parseInt(r.charAt(1),16)/15,parseInt(r.charAt(2),16)/15,t);if(a===6)return this.setHex(parseInt(r,16),t);dt("Color: Invalid hex color "+e)}else if(e&&e.length>0)return this.setColorName(e,t);return this}setColorName(e,t=tn){let n=Im[e.toLowerCase()];return n!==void 0?this.setHex(n,t):dt("Color: Unknown color "+e),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(e){return this.r=e.r,this.g=e.g,this.b=e.b,this}copySRGBToLinear(e){return this.r=ir(e.r),this.g=ir(e.g),this.b=ir(e.b),this}copyLinearToSRGB(e){return this.r=Eo(e.r),this.g=Eo(e.g),this.b=Eo(e.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(e=tn){return It.workingToColorSpace(ci.copy(this),e),Math.round(Dt(ci.r*255,0,255))*65536+Math.round(Dt(ci.g*255,0,255))*256+Math.round(Dt(ci.b*255,0,255))}getHexString(e=tn){return("000000"+this.getHex(e).toString(16)).slice(-6)}getHSL(e,t=It.workingColorSpace){It.workingToColorSpace(ci.copy(this),t);let n=ci.r,s=ci.g,r=ci.b,a=Math.max(n,s,r),o=Math.min(n,s,r),c,l,h=(o+a)/2;if(o===a)c=0,l=0;else{let u=a-o;switch(l=h<=.5?u/(a+o):u/(2-a-o),a){case n:c=(s-r)/u+(s<r?6:0);break;case s:c=(r-n)/u+2;break;case r:c=(n-s)/u+4;break}c/=6}return e.h=c,e.s=l,e.l=h,e}getRGB(e,t=It.workingColorSpace){return It.workingToColorSpace(ci.copy(this),t),e.r=ci.r,e.g=ci.g,e.b=ci.b,e}getStyle(e=tn){It.workingToColorSpace(ci.copy(this),e);let t=ci.r,n=ci.g,s=ci.b;return e!==tn?`color(${e} ${t.toFixed(3)} ${n.toFixed(3)} ${s.toFixed(3)})`:`rgb(${Math.round(t*255)},${Math.round(n*255)},${Math.round(s*255)})`}offsetHSL(e,t,n){return this.getHSL(Lr),this.setHSL(Lr.h+e,Lr.s+t,Lr.l+n)}add(e){return this.r+=e.r,this.g+=e.g,this.b+=e.b,this}addColors(e,t){return this.r=e.r+t.r,this.g=e.g+t.g,this.b=e.b+t.b,this}addScalar(e){return this.r+=e,this.g+=e,this.b+=e,this}sub(e){return this.r=Math.max(0,this.r-e.r),this.g=Math.max(0,this.g-e.g),this.b=Math.max(0,this.b-e.b),this}multiply(e){return this.r*=e.r,this.g*=e.g,this.b*=e.b,this}multiplyScalar(e){return this.r*=e,this.g*=e,this.b*=e,this}lerp(e,t){return this.r+=(e.r-this.r)*t,this.g+=(e.g-this.g)*t,this.b+=(e.b-this.b)*t,this}lerpColors(e,t,n){return this.r=e.r+(t.r-e.r)*n,this.g=e.g+(t.g-e.g)*n,this.b=e.b+(t.b-e.b)*n,this}lerpHSL(e,t){this.getHSL(Lr),e.getHSL(zl);let n=Rc(Lr.h,zl.h,t),s=Rc(Lr.s,zl.s,t),r=Rc(Lr.l,zl.l,t);return this.setHSL(n,s,r),this}setFromVector3(e){return this.r=e.x,this.g=e.y,this.b=e.z,this}applyMatrix3(e){let t=this.r,n=this.g,s=this.b,r=e.elements;return this.r=r[0]*t+r[3]*n+r[6]*s,this.g=r[1]*t+r[4]*n+r[7]*s,this.b=r[2]*t+r[5]*n+r[8]*s,this}equals(e){return e.r===this.r&&e.g===this.g&&e.b===this.b}fromArray(e,t=0){return this.r=e[t],this.g=e[t+1],this.b=e[t+2],this}toArray(e=[],t=0){return e[t]=this.r,e[t+1]=this.g,e[t+2]=this.b,e}fromBufferAttribute(e,t){return this.r=e.getX(t),this.g=e.getY(t),this.b=e.getZ(t),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},ci=new at;at.NAMES=Im;var $i=class extends gn{constructor(){super(),this.isScene=!0,this.type="Scene",this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new Vi,this.environmentIntensity=1,this.environmentRotation=new Vi,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}copy(e,t){return super.copy(e,t),this.background=e.background!==null?e.background.clone():null,this.environment=e.environment!==null?e.environment.clone():null,this.fog=e.fog!==null?e.fog.clone():null,this.backgroundBlurriness=e.backgroundBlurriness,this.backgroundIntensity=e.backgroundIntensity,this.backgroundRotation.copy(e.backgroundRotation),this.environmentIntensity=e.environmentIntensity,this.environmentRotation.copy(e.environmentRotation),this.overrideMaterial=e.overrideMaterial!==null?e.overrideMaterial.clone():null,this.matrixAutoUpdate=e.matrixAutoUpdate,this}toJSON(e){let t=super.toJSON(e);return this.fog!==null&&(t.object.fog=this.fog.toJSON()),t.object.backgroundBlurriness=this.backgroundBlurriness,t.object.backgroundIntensity=this.backgroundIntensity,t.object.backgroundRotation=this.backgroundRotation.toArray(),t.object.environmentIntensity=this.environmentIntensity,t.object.environmentRotation=this.environmentRotation.toArray(),t}},cs=new U,Zs=new U,uf=new U,$s=new U,ho=new U,uo=new U,gp=new U,ff=new U,df=new U,pf=new U,mf=new Pt,gf=new Pt,bf=new Pt,nr=class i{constructor(e=new U,t=new U,n=new U){this.a=e,this.b=t,this.c=n}static getNormal(e,t,n,s){s.subVectors(n,t),cs.subVectors(e,t),s.cross(cs);let r=s.lengthSq();return r>0?s.multiplyScalar(1/Math.sqrt(r)):s.set(0,0,0)}static getBarycoord(e,t,n,s,r){cs.subVectors(s,t),Zs.subVectors(n,t),uf.subVectors(e,t);let a=cs.dot(cs),o=cs.dot(Zs),c=cs.dot(uf),l=Zs.dot(Zs),h=Zs.dot(uf),u=a*l-o*o;if(u===0)return r.set(0,0,0),null;let f=1/u,d=(l*c-o*h)*f,m=(a*h-o*c)*f;return r.set(1-d-m,m,d)}static containsPoint(e,t,n,s){return this.getBarycoord(e,t,n,s,$s)===null?!1:$s.x>=0&&$s.y>=0&&$s.x+$s.y<=1}static getInterpolation(e,t,n,s,r,a,o,c){return this.getBarycoord(e,t,n,s,$s)===null?(c.x=0,c.y=0,"z"in c&&(c.z=0),"w"in c&&(c.w=0),null):(c.setScalar(0),c.addScaledVector(r,$s.x),c.addScaledVector(a,$s.y),c.addScaledVector(o,$s.z),c)}static getInterpolatedAttribute(e,t,n,s,r,a){return mf.setScalar(0),gf.setScalar(0),bf.setScalar(0),mf.fromBufferAttribute(e,t),gf.fromBufferAttribute(e,n),bf.fromBufferAttribute(e,s),a.setScalar(0),a.addScaledVector(mf,r.x),a.addScaledVector(gf,r.y),a.addScaledVector(bf,r.z),a}static isFrontFacing(e,t,n,s){return cs.subVectors(n,t),Zs.subVectors(e,t),cs.cross(Zs).dot(s)<0}set(e,t,n){return this.a.copy(e),this.b.copy(t),this.c.copy(n),this}setFromPointsAndIndices(e,t,n,s){return this.a.copy(e[t]),this.b.copy(e[n]),this.c.copy(e[s]),this}setFromAttributeAndIndices(e,t,n,s){return this.a.fromBufferAttribute(e,t),this.b.fromBufferAttribute(e,n),this.c.fromBufferAttribute(e,s),this}clone(){return new this.constructor().copy(this)}copy(e){return this.a.copy(e.a),this.b.copy(e.b),this.c.copy(e.c),this}getArea(){return cs.subVectors(this.c,this.b),Zs.subVectors(this.a,this.b),cs.cross(Zs).length()*.5}getMidpoint(e){return e.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(e){return i.getNormal(this.a,this.b,this.c,e)}getPlane(e){return e.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(e,t){return i.getBarycoord(e,this.a,this.b,this.c,t)}getInterpolation(e,t,n,s,r){return i.getInterpolation(e,this.a,this.b,this.c,t,n,s,r)}containsPoint(e){return i.containsPoint(e,this.a,this.b,this.c)}isFrontFacing(e){return i.isFrontFacing(this.a,this.b,this.c,e)}intersectsBox(e){return e.intersectsTriangle(this)}closestPointToPoint(e,t){let n=this.a,s=this.b,r=this.c,a,o;ho.subVectors(s,n),uo.subVectors(r,n),ff.subVectors(e,n);let c=ho.dot(ff),l=uo.dot(ff);if(c<=0&&l<=0)return t.copy(n);df.subVectors(e,s);let h=ho.dot(df),u=uo.dot(df);if(h>=0&&u<=h)return t.copy(s);let f=c*u-h*l;if(f<=0&&c>=0&&h<=0&&c-h>0)return a=c/(c-h),t.copy(n).addScaledVector(ho,a);pf.subVectors(e,r);let d=ho.dot(pf),m=uo.dot(pf);if(m>=0&&d<=m)return t.copy(r);let x=d*l-c*m;if(x<=0&&l>=0&&m<=0)return o=l/(l-m),t.copy(n).addScaledVector(uo,o);let g=h*m-d*u;if(g<=0&&u-h>=0&&d-m>=0)return gp.subVectors(r,s),o=(u-h)/(u-h+(d-m)),t.copy(s).addScaledVector(gp,o);let p=1/(g+x+f);return a=x*p,o=f*p,t.copy(n).addScaledVector(ho,a).addScaledVector(uo,o)}equals(e){return e.a.equals(this.a)&&e.b.equals(this.b)&&e.c.equals(this.c)}},Mi=class{constructor(e=new U(1/0,1/0,1/0),t=new U(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=e,this.max=t}set(e,t){return this.min.copy(e),this.max.copy(t),this}setFromArray(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t+=3)this.expandByPoint(ls.fromArray(e,t));return this}setFromBufferAttribute(e){this.makeEmpty();for(let t=0,n=e.count;t<n;t++)this.expandByPoint(ls.fromBufferAttribute(e,t));return this}setFromPoints(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t++)this.expandByPoint(e[t]);return this}setFromCenterAndSize(e,t){let n=ls.copy(t).multiplyScalar(.5);return this.min.copy(e).sub(n),this.max.copy(e).add(n),this}setFromObject(e,t=!1){return this.makeEmpty(),this.expandByObject(e,t)}clone(){return new this.constructor().copy(this)}copy(e){return this.min.copy(e.min),this.max.copy(e.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(e){return this.isEmpty()?e.set(0,0,0):e.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(e){return this.isEmpty()?e.set(0,0,0):e.subVectors(this.max,this.min)}expandByPoint(e){return this.min.min(e),this.max.max(e),this}expandByVector(e){return this.min.sub(e),this.max.add(e),this}expandByScalar(e){return this.min.addScalar(-e),this.max.addScalar(e),this}expandByObject(e,t=!1){e.updateWorldMatrix(!1,!1);let n=e.geometry;if(n!==void 0){let r=n.getAttribute("position");if(t===!0&&r!==void 0&&e.isInstancedMesh!==!0&&e.isBatchedMesh!==!0)for(let a=0,o=r.count;a<o;a++)e.isMesh===!0?e.getVertexPosition(a,ls):ls.fromBufferAttribute(r,a),ls.applyMatrix4(e.matrixWorld),this.expandByPoint(ls);else e.boundingBox!==void 0?(e.boundingBox===null&&e.computeBoundingBox(),Hl.copy(e.boundingBox)):(n.boundingBox===null&&n.computeBoundingBox(),Hl.copy(n.boundingBox)),Hl.applyMatrix4(e.matrixWorld),this.union(Hl)}let s=e.children;for(let r=0,a=s.length;r<a;r++)this.expandByObject(s[r],t);return this}containsPoint(e){return e.x>=this.min.x&&e.x<=this.max.x&&e.y>=this.min.y&&e.y<=this.max.y&&e.z>=this.min.z&&e.z<=this.max.z}containsBox(e){return this.min.x<=e.min.x&&e.max.x<=this.max.x&&this.min.y<=e.min.y&&e.max.y<=this.max.y&&this.min.z<=e.min.z&&e.max.z<=this.max.z}getParameter(e,t){return t.set((e.x-this.min.x)/(this.max.x-this.min.x),(e.y-this.min.y)/(this.max.y-this.min.y),(e.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(e){return e.max.x>=this.min.x&&e.min.x<=this.max.x&&e.max.y>=this.min.y&&e.min.y<=this.max.y&&e.max.z>=this.min.z&&e.min.z<=this.max.z}intersectsSphere(e){return this.clampPoint(e.center,ls),ls.distanceToSquared(e.center)<=e.radius*e.radius}intersectsPlane(e){let t,n;return e.normal.x>0?(t=e.normal.x*this.min.x,n=e.normal.x*this.max.x):(t=e.normal.x*this.max.x,n=e.normal.x*this.min.x),e.normal.y>0?(t+=e.normal.y*this.min.y,n+=e.normal.y*this.max.y):(t+=e.normal.y*this.max.y,n+=e.normal.y*this.min.y),e.normal.z>0?(t+=e.normal.z*this.min.z,n+=e.normal.z*this.max.z):(t+=e.normal.z*this.max.z,n+=e.normal.z*this.min.z),t<=-e.constant&&n>=-e.constant}intersectsTriangle(e){if(this.isEmpty())return!1;this.getCenter(gc),Gl.subVectors(this.max,gc),fo.subVectors(e.a,gc),po.subVectors(e.b,gc),mo.subVectors(e.c,gc),Fr.subVectors(po,fo),Nr.subVectors(mo,po),ha.subVectors(fo,mo);let t=[0,-Fr.z,Fr.y,0,-Nr.z,Nr.y,0,-ha.z,ha.y,Fr.z,0,-Fr.x,Nr.z,0,-Nr.x,ha.z,0,-ha.x,-Fr.y,Fr.x,0,-Nr.y,Nr.x,0,-ha.y,ha.x,0];return!xf(t,fo,po,mo,Gl)||(t=[1,0,0,0,1,0,0,0,1],!xf(t,fo,po,mo,Gl))?!1:(Vl.crossVectors(Fr,Nr),t=[Vl.x,Vl.y,Vl.z],xf(t,fo,po,mo,Gl))}clampPoint(e,t){return t.copy(e).clamp(this.min,this.max)}distanceToPoint(e){return this.clampPoint(e,ls).distanceTo(e)}getBoundingSphere(e){return this.isEmpty()?e.makeEmpty():(this.getCenter(e.center),e.radius=this.getSize(ls).length()*.5),e}intersect(e){return this.min.max(e.min),this.max.min(e.max),this.isEmpty()&&this.makeEmpty(),this}union(e){return this.min.min(e.min),this.max.max(e.max),this}applyMatrix4(e){return this.isEmpty()?this:(Qs[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(e),Qs[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(e),Qs[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(e),Qs[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(e),Qs[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(e),Qs[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(e),Qs[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(e),Qs[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(e),this.setFromPoints(Qs),this)}translate(e){return this.min.add(e),this.max.add(e),this}equals(e){return e.min.equals(this.min)&&e.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(e){return this.min.fromArray(e.min),this.max.fromArray(e.max),this}},Qs=[new U,new U,new U,new U,new U,new U,new U,new U],ls=new U,Hl=new Mi,fo=new U,po=new U,mo=new U,Fr=new U,Nr=new U,ha=new U,gc=new U,Gl=new U,Vl=new U,ua=new U;function xf(i,e,t,n,s){for(let r=0,a=i.length-3;r<=a;r+=3){ua.fromArray(i,r);let o=s.x*Math.abs(ua.x)+s.y*Math.abs(ua.y)+s.z*Math.abs(ua.z),c=e.dot(ua),l=t.dot(ua),h=n.dot(ua);if(Math.max(-Math.max(c,l,h),Math.min(c,l,h))>o)return!1}return!0}var Bn=new U,Wl=new ut,Vb=0,zt=class extends Es{constructor(e,t,n=!1){if(super(),Array.isArray(e))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:Vb++}),this.name="",this.array=e,this.itemSize=t,this.count=e!==void 0?e.length/t:0,this.normalized=n,this.usage=pd,this.updateRanges=[],this.gpuType=Wi,this.version=0,this._normalizationScale=e!==void 0?Su(e):void 0}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.name=e.name,this.array=new e.array.constructor(e.array),this.itemSize=e.itemSize,this.count=e.count,this.normalized=e.normalized,this.usage=e.usage,this.gpuType=e.gpuType,this._normalizationScale=e._normalizationScale,this}copyAt(e,t,n){e*=this.itemSize,n*=t.itemSize;for(let s=0,r=this.itemSize;s<r;s++)this.array[e+s]=t.array[n+s];return this}copyArray(e){return this.array.set(e),this}applyMatrix3(e){if(this.itemSize===2)for(let t=0,n=this.count;t<n;t++)Wl.fromBufferAttribute(this,t),Wl.applyMatrix3(e),this.setXY(t,Wl.x,Wl.y);else if(this.itemSize===3)for(let t=0,n=this.count;t<n;t++)Bn.fromBufferAttribute(this,t),Bn.applyMatrix3(e),this.setXYZ(t,Bn.x,Bn.y,Bn.z);return this}applyMatrix4(e){for(let t=0,n=this.count;t<n;t++)Bn.fromBufferAttribute(this,t),Bn.applyMatrix4(e),this.setXYZ(t,Bn.x,Bn.y,Bn.z);return this}applyNormalMatrix(e){for(let t=0,n=this.count;t<n;t++)Bn.fromBufferAttribute(this,t),Bn.applyNormalMatrix(e),this.setXYZ(t,Bn.x,Bn.y,Bn.z);return this}transformDirection(e){for(let t=0,n=this.count;t<n;t++)Bn.fromBufferAttribute(this,t),Bn.transformDirection(e),this.setXYZ(t,Bn.x,Bn.y,Bn.z);return this}set(e,t=0){return this.array.set(e,t),this}getComponent(e,t){let n=this.array[e*this.itemSize+t];return this.normalized&&(n=this._denormalize(n)),n}setComponent(e,t,n){return this.normalized&&(n=this._normalize(n)),this.array[e*this.itemSize+t]=n,this}getX(e){let t=this.array[e*this.itemSize];return this.normalized&&(t=this._denormalize(t)),t}setX(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize]=t,this}getY(e){let t=this.array[e*this.itemSize+1];return this.normalized&&(t=this._denormalize(t)),t}setY(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+1]=t,this}getZ(e){let t=this.array[e*this.itemSize+2];return this.normalized&&(t=this._denormalize(t)),t}setZ(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+2]=t,this}getW(e){let t=this.array[e*this.itemSize+3];return this.normalized&&(t=this._denormalize(t)),t}setW(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+3]=t,this}setXY(e,t,n){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n)),this.array[e+0]=t,this.array[e+1]=n,this}setXYZ(e,t,n,s){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n),s=this._normalize(s)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=s,this}setXYZW(e,t,n,s,r){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n),s=this._normalize(s),r=this._normalize(r)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=s,this.array[e+3]=r,this}onUpload(e){return this.onUploadCallback=e,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let e={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return e.name=this.name,e.usage=this.usage,e.gpuType=this.gpuType,e}dispose(){this.dispatchEvent({type:"dispose"})}_denormalize(e){let t=this._normalizationScale;return t!==void 0?Math.max(e/t,-1):xd(e,this.array)}_normalize(e){let t=this._normalizationScale;return t!==void 0?Math.round(e*t):vd(e,this.array)}};var rr=class extends zt{constructor(e,t,n){super(new Uint16Array(e),t,n)}};var ar=class extends zt{constructor(e,t,n){super(new Uint32Array(e),t,n)}};var Ot=class extends zt{constructor(e,t,n){super(new Float32Array(e),t,n)}},Wb=new Mi,bc=new U,vf=new U,In=class{constructor(e=new U,t=-1){this.isSphere=!0,this.center=e,this.radius=t}set(e,t){return this.center.copy(e),this.radius=t,this}setFromPoints(e,t){let n=this.center;t!==void 0?n.copy(t):Wb.setFromPoints(e).getCenter(n);let s=0;for(let r=0,a=e.length;r<a;r++)s=Math.max(s,n.distanceToSquared(e[r]));return this.radius=Math.sqrt(s),this}copy(e){return this.center.copy(e.center),this.radius=e.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(e){return e.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(e){return e.distanceTo(this.center)-this.radius}intersectsSphere(e){let t=this.radius+e.radius;return e.center.distanceToSquared(this.center)<=t*t}intersectsBox(e){return e.intersectsSphere(this)}intersectsPlane(e){return Math.abs(e.distanceToPoint(this.center))<=this.radius}clampPoint(e,t){let n=this.center.distanceToSquared(e);return t.copy(e),n>this.radius*this.radius&&(t.sub(this.center).normalize(),t.multiplyScalar(this.radius).add(this.center)),t}getBoundingBox(e){return this.isEmpty()?(e.makeEmpty(),e):(e.set(this.center,this.center),e.expandByScalar(this.radius),e)}applyMatrix4(e){return this.center.applyMatrix4(e),this.radius=this.radius*e.getMaxScaleOnAxis(),this}translate(e){return this.center.add(e),this}expandByPoint(e){if(this.isEmpty())return this.center.copy(e),this.radius=0,this;bc.subVectors(e,this.center);let t=bc.lengthSq();if(t>this.radius*this.radius){let n=Math.sqrt(t),s=(n-this.radius)*.5;this.center.addScaledVector(bc,s/n),this.radius+=s}return this}union(e){return e.isEmpty()?this:this.isEmpty()?(this.copy(e),this):(this.center.equals(e.center)===!0?this.radius=Math.max(this.radius,e.radius):(vf.subVectors(e.center,this.center).setLength(e.radius),this.expandByPoint(bc.copy(e.center).add(vf)),this.expandByPoint(bc.copy(e.center).sub(vf))),this)}equals(e){return e.center.equals(this.center)&&e.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(e){return this.radius=e.radius,this.center.fromArray(e.center),this}},qb=0,Ji=new $e,_f=new gn,go=new U,Hi=new Mi,xc=new Mi,Zn=new U,Jt=class i extends Es{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:qb++}),this.uuid=Ds(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(e){return Array.isArray(e)?this.index=new(gb(e)?ar:rr)(e,1):this.index=e,this}setIndirect(e,t=0){return this.indirect=e,this.indirectOffset=t,this}getIndirect(){return this.indirect}getAttribute(e){return this.attributes[e]}setAttribute(e,t){return this.attributes[e]=t,this}deleteAttribute(e){return delete this.attributes[e],this}hasAttribute(e){return this.attributes[e]!==void 0}addGroup(e,t,n=0){this.groups.push({start:e,count:t,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(e,t){this.drawRange.start=e,this.drawRange.count=t}applyMatrix4(e){let t=this.attributes.position;t!==void 0&&(t.applyMatrix4(e),t.needsUpdate=!0);let n=this.attributes.normal;if(n!==void 0){let r=new Mt().getNormalMatrix(e);n.applyNormalMatrix(r),n.needsUpdate=!0}let s=this.attributes.tangent;return s!==void 0&&(s.transformDirection(e),s.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this._transformed=!0,this}applyQuaternion(e){return Ji.makeRotationFromQuaternion(e),this.applyMatrix4(Ji),this}rotateX(e){return Ji.makeRotationX(e),this.applyMatrix4(Ji),this}rotateY(e){return Ji.makeRotationY(e),this.applyMatrix4(Ji),this}rotateZ(e){return Ji.makeRotationZ(e),this.applyMatrix4(Ji),this}translate(e,t,n){return Ji.makeTranslation(e,t,n),this.applyMatrix4(Ji),this}scale(e,t,n){return Ji.makeScale(e,t,n),this.applyMatrix4(Ji),this}lookAt(e){return _f.lookAt(e),_f.updateMatrix(),this.applyMatrix4(_f.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(go).negate(),this.translate(go.x,go.y,go.z),this}setFromPoints(e){let t=this.getAttribute("position");if(t===void 0){let n=[];for(let s=0,r=e.length;s<r;s++){let a=e[s];n.push(a.x,a.y,a.z||0)}this.setAttribute("position",new Ot(n,3))}else{let n=Math.min(e.length,t.count);for(let s=0;s<n;s++){let r=e[s];t.setXYZ(s,r.x,r.y,r.z||0)}e.length>t.count&&dt("BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),t.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new Mi);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute){wt("BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new U(-1/0,-1/0,-1/0),new U(1/0,1/0,1/0));return}if(e!==void 0){if(this.boundingBox.setFromBufferAttribute(e),t)for(let n=0,s=t.length;n<s;n++){let r=t[n];Hi.setFromBufferAttribute(r),this.morphTargetsRelative?(Zn.addVectors(this.boundingBox.min,Hi.min),this.boundingBox.expandByPoint(Zn),Zn.addVectors(this.boundingBox.max,Hi.max),this.boundingBox.expandByPoint(Zn)):(this.boundingBox.expandByPoint(Hi.min),this.boundingBox.expandByPoint(Hi.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&wt('BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new In);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute){wt("BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new U,1/0);return}if(e){let n=this.boundingSphere.center;if(Hi.setFromBufferAttribute(e),t)for(let r=0,a=t.length;r<a;r++){let o=t[r];xc.setFromBufferAttribute(o),this.morphTargetsRelative?(Zn.addVectors(Hi.min,xc.min),Hi.expandByPoint(Zn),Zn.addVectors(Hi.max,xc.max),Hi.expandByPoint(Zn)):(Hi.expandByPoint(xc.min),Hi.expandByPoint(xc.max))}Hi.getCenter(n);let s=0;for(let r=0,a=e.count;r<a;r++)Zn.fromBufferAttribute(e,r),s=Math.max(s,n.distanceToSquared(Zn));if(t)for(let r=0,a=t.length;r<a;r++){let o=t[r],c=this.morphTargetsRelative;for(let l=0,h=o.count;l<h;l++)Zn.fromBufferAttribute(o,l),c&&(go.fromBufferAttribute(e,l),Zn.add(go)),s=Math.max(s,n.distanceToSquared(Zn))}this.boundingSphere.radius=Math.sqrt(s),isNaN(this.boundingSphere.radius)&&wt('BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){let e=this.index,t=this.attributes;if(e===null||t.position===void 0||t.normal===void 0||t.uv===void 0){wt("BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}let n=t.position,s=t.normal,r=t.uv,a=this.getAttribute("tangent");(a===void 0||a.count!==n.count)&&(a=new zt(new Float32Array(4*n.count),4),this.setAttribute("tangent",a));let o=[],c=[],l=new Uint8Array(n.count);for(let F=0;F<n.count;F++)o[F]=new U,c[F]=new U;let h=new U,u=new U,f=new U,d=new ut,m=new ut,x=new ut,g=new U,p=new U;function b(F,P,O){l[F]=l[P]=l[O]=1,h.fromBufferAttribute(n,F),u.fromBufferAttribute(n,P),f.fromBufferAttribute(n,O),d.fromBufferAttribute(r,F),m.fromBufferAttribute(r,P),x.fromBufferAttribute(r,O),u.sub(h),f.sub(h),m.sub(d),x.sub(d);let k=1/(m.x*x.y-x.x*m.y);isFinite(k)&&(g.copy(u).multiplyScalar(x.y).addScaledVector(f,-m.y).multiplyScalar(k),p.copy(f).multiplyScalar(m.x).addScaledVector(u,-x.x).multiplyScalar(k),o[F].add(g),o[P].add(g),o[O].add(g),c[F].add(p),c[P].add(p),c[O].add(p))}let y=this.groups;y.length===0&&(y=[{start:0,count:e.count}]);for(let F=0,P=y.length;F<P;++F){let O=y[F],k=O.start,Y=O.count;for(let L=k,H=k+Y;L<H;L+=3)b(e.getX(L+0),e.getX(L+1),e.getX(L+2))}let _=new U,S=new U,T=new U,v=new U;function w(F){T.fromBufferAttribute(s,F),v.copy(T);let P=o[F];_.copy(P),_.sub(T.multiplyScalar(T.dot(P))).normalize(),S.crossVectors(v,P);let k=S.dot(c[F])<0?-1:1;a.setXYZW(F,_.x,_.y,_.z,k)}for(let F=0,P=n.count;F<P;++F)l[F]&&w(F);this._transformed=!0}computeVertexNormals(){let e=this.index,t=this.getAttribute("position");if(t!==void 0){let n=this.getAttribute("normal");if(n===void 0||n.count!==t.count)n=new zt(new Float32Array(t.count*3),3),this.setAttribute("normal",n);else for(let f=0,d=n.count;f<d;f++)n.setXYZ(f,0,0,0);let s=new U,r=new U,a=new U,o=new U,c=new U,l=new U,h=new U,u=new U;if(e)for(let f=0,d=e.count;f<d;f+=3){let m=e.getX(f+0),x=e.getX(f+1),g=e.getX(f+2);s.fromBufferAttribute(t,m),r.fromBufferAttribute(t,x),a.fromBufferAttribute(t,g),h.subVectors(a,r),u.subVectors(s,r),h.cross(u),o.fromBufferAttribute(n,m),c.fromBufferAttribute(n,x),l.fromBufferAttribute(n,g),o.add(h),c.add(h),l.add(h),n.setXYZ(m,o.x,o.y,o.z),n.setXYZ(x,c.x,c.y,c.z),n.setXYZ(g,l.x,l.y,l.z)}else for(let f=0,d=t.count;f<d;f+=3)s.fromBufferAttribute(t,f+0),r.fromBufferAttribute(t,f+1),a.fromBufferAttribute(t,f+2),h.subVectors(a,r),u.subVectors(s,r),h.cross(u),n.setXYZ(f+0,h.x,h.y,h.z),n.setXYZ(f+1,h.x,h.y,h.z),n.setXYZ(f+2,h.x,h.y,h.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){let e=this.attributes.normal;for(let t=0,n=e.count;t<n;t++)Zn.fromBufferAttribute(e,t),Zn.normalize(),e.setXYZ(t,Zn.x,Zn.y,Zn.z)}toNonIndexed(){function e(o,c){let l=o.array,h=o.itemSize,u=o.normalized,f=new l.constructor(c.length*h),d=0,m=0;for(let x=0,g=c.length;x<g;x++){o.isInterleavedBufferAttribute?d=c[x]*o.data.stride+o.offset:d=c[x]*h;for(let p=0;p<h;p++)f[m++]=l[d++]}return new zt(f,h,u)}if(this.index===null)return dt("BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;let t=new i,n=this.index.array,s=this.attributes;for(let o in s){let c=s[o],l=e(c,n);t.setAttribute(o,l)}let r=this.morphAttributes;for(let o in r){let c=[],l=r[o];for(let h=0,u=l.length;h<u;h++){let f=l[h],d=e(f,n);c.push(d)}t.morphAttributes[o]=c}t.morphTargetsRelative=this.morphTargetsRelative;let a=this.groups;for(let o=0,c=a.length;o<c;o++){let l=a[o];t.addGroup(l.start,l.count,l.materialIndex)}return t}toJSON(){let e={metadata:{version:4.7,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(e.uuid=this.uuid,e.type=this.parameters!==void 0&&this._transformed===!0?"BufferGeometry":this.type,e.name=this.name,Object.keys(this.userData).length>0&&(e.userData=this.userData),this.parameters!==void 0&&this._transformed!==!0){let c=this.parameters;for(let l in c)c[l]!==void 0&&(e[l]=c[l]);return e}e.data={attributes:{}};let t=this.index;t!==null&&(e.data.index={type:t.array.constructor.name,array:Array.prototype.slice.call(t.array)});let n=this.attributes;for(let c in n){let l=n[c];e.data.attributes[c]=l.toJSON(e.data)}let s={},r=!1;for(let c in this.morphAttributes){let l=this.morphAttributes[c],h=[];for(let u=0,f=l.length;u<f;u++){let d=l[u];h.push(d.toJSON(e.data))}h.length>0&&(s[c]=h,r=!0)}r&&(e.data.morphAttributes=s,e.data.morphTargetsRelative=this.morphTargetsRelative);let a=this.groups;a.length>0&&(e.data.groups=JSON.parse(JSON.stringify(a)));let o=this.boundingSphere;return o!==null&&(e.data.boundingSphere=o.toJSON()),e}clone(){return new this.constructor().copy(this)}copy(e){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let t={};this.name=e.name;let n=e.index;n!==null&&this.setIndex(n.clone());let s=e.attributes;for(let l in s){let h=s[l];this.setAttribute(l,h.clone(t))}let r=e.morphAttributes;for(let l in r){let h=[],u=r[l];for(let f=0,d=u.length;f<d;f++)h.push(u[f].clone(t));this.morphAttributes[l]=h}this.morphTargetsRelative=e.morphTargetsRelative;let a=e.groups;for(let l=0,h=a.length;l<h;l++){let u=a[l];this.addGroup(u.start,u.count,u.materialIndex)}let o=e.boundingBox;o!==null&&(this.boundingBox=o.clone());let c=e.boundingSphere;return c!==null&&(this.boundingSphere=c.clone()),this.drawRange.start=e.drawRange.start,this.drawRange.count=e.drawRange.count,this.userData=e.userData,this._transformed=e._transformed,this}dispose(){this.dispatchEvent({type:"dispose"})}},va=class{constructor(e,t){this.isInterleavedBuffer=!0,this.array=e,this.stride=t,this.count=e!==void 0?e.length/t:0,this.usage=pd,this.updateRanges=[],this.version=0,this.uuid=Ds()}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.array=new e.array.constructor(e.array),this.count=e.count,this.stride=e.stride,this.usage=e.usage,this}copyAt(e,t,n){e*=this.stride,n*=t.stride;for(let s=0,r=this.stride;s<r;s++)this.array[e+s]=t.array[n+s];return this}set(e,t=0){return this.array.set(e,t),this}clone(e){e.arrayBuffers===void 0&&(e.arrayBuffers={});let t=bp(this.array);e.arrayBuffers[t]===void 0&&(e.arrayBuffers[t]=this.array.slice(0).buffer);let n=new this.array.constructor(e.arrayBuffers[t]),s=new this.constructor(n,this.stride);return s.setUsage(this.usage),s}onUpload(e){return this.onUploadCallback=e,this}toJSON(e){e.arrayBuffers===void 0&&(e.arrayBuffers={});let t=bp(this.array);e.arrayBuffers[t]===void 0&&(e.arrayBuffers[t]=Array.from(new Uint32Array(this.array.slice(0).buffer)));let n={uuid:this.uuid,buffer:t,type:this.array.constructor.name,stride:this.stride};return n.usage=this.usage,n}};function bp(i){return i.buffer._uuid===void 0&&(i.buffer._uuid=Ds()),i.byteOffset===0&&i.byteLength===i.buffer.byteLength?i.buffer._uuid:i.buffer._uuid+":"+i.byteOffset+":"+i.byteLength}var yi=new U,kr=class i{constructor(e,t,n,s=!1){this.isInterleavedBufferAttribute=!0,this.name="",this.data=e,this.itemSize=t,this.offset=n,this.normalized=s,this._normalizationScale=e!==void 0?Su(e.array):void 0}get count(){return this.data.count}get array(){return this.data.array}set needsUpdate(e){this.data.needsUpdate=e}applyMatrix4(e){for(let t=0,n=this.data.count;t<n;t++)yi.fromBufferAttribute(this,t),yi.applyMatrix4(e),this.setXYZ(t,yi.x,yi.y,yi.z);return this}applyNormalMatrix(e){for(let t=0,n=this.count;t<n;t++)yi.fromBufferAttribute(this,t),yi.applyNormalMatrix(e),this.setXYZ(t,yi.x,yi.y,yi.z);return this}transformDirection(e){for(let t=0,n=this.count;t<n;t++)yi.fromBufferAttribute(this,t),yi.transformDirection(e),this.setXYZ(t,yi.x,yi.y,yi.z);return this}getComponent(e,t){let n=this.array[e*this.data.stride+this.offset+t];return this.normalized&&(n=this._denormalize(n)),n}setComponent(e,t,n){return this.normalized&&(n=this._normalize(n)),this.data.array[e*this.data.stride+this.offset+t]=n,this}setX(e,t){return this.normalized&&(t=this._normalize(t)),this.data.array[e*this.data.stride+this.offset]=t,this}setY(e,t){return this.normalized&&(t=this._normalize(t)),this.data.array[e*this.data.stride+this.offset+1]=t,this}setZ(e,t){return this.normalized&&(t=this._normalize(t)),this.data.array[e*this.data.stride+this.offset+2]=t,this}setW(e,t){return this.normalized&&(t=this._normalize(t)),this.data.array[e*this.data.stride+this.offset+3]=t,this}getX(e){let t=this.data.array[e*this.data.stride+this.offset];return this.normalized&&(t=this._denormalize(t)),t}getY(e){let t=this.data.array[e*this.data.stride+this.offset+1];return this.normalized&&(t=this._denormalize(t)),t}getZ(e){let t=this.data.array[e*this.data.stride+this.offset+2];return this.normalized&&(t=this._denormalize(t)),t}getW(e){let t=this.data.array[e*this.data.stride+this.offset+3];return this.normalized&&(t=this._denormalize(t)),t}setXY(e,t,n){return e=e*this.data.stride+this.offset,this.normalized&&(t=this._normalize(t),n=this._normalize(n)),this.data.array[e+0]=t,this.data.array[e+1]=n,this}setXYZ(e,t,n,s){return e=e*this.data.stride+this.offset,this.normalized&&(t=this._normalize(t),n=this._normalize(n),s=this._normalize(s)),this.data.array[e+0]=t,this.data.array[e+1]=n,this.data.array[e+2]=s,this}setXYZW(e,t,n,s,r){return e=e*this.data.stride+this.offset,this.normalized&&(t=this._normalize(t),n=this._normalize(n),s=this._normalize(s),r=this._normalize(r)),this.data.array[e+0]=t,this.data.array[e+1]=n,this.data.array[e+2]=s,this.data.array[e+3]=r,this}clone(e){if(e===void 0){Pc("InterleavedBufferAttribute.clone(): Cloning an interleaved buffer attribute will de-interleave buffer data.");let t=[];for(let n=0;n<this.count;n++){let s=n*this.data.stride+this.offset;for(let r=0;r<this.itemSize;r++)t.push(this.data.array[s+r])}return new zt(new this.array.constructor(t),this.itemSize,this.normalized)}else return e.interleavedBuffers===void 0&&(e.interleavedBuffers={}),e.interleavedBuffers[this.data.uuid]===void 0&&(e.interleavedBuffers[this.data.uuid]=this.data.clone(e)),new i(e.interleavedBuffers[this.data.uuid],this.itemSize,this.offset,this.normalized)}toJSON(e){if(e===void 0){Pc("InterleavedBufferAttribute.toJSON(): Serializing an interleaved buffer attribute will de-interleave buffer data.");let t=[];for(let n=0;n<this.count;n++){let s=n*this.data.stride+this.offset;for(let r=0;r<this.itemSize;r++)t.push(this.data.array[s+r])}return{itemSize:this.itemSize,type:this.array.constructor.name,array:t,normalized:this.normalized}}else return e.interleavedBuffers===void 0&&(e.interleavedBuffers={}),e.interleavedBuffers[this.data.uuid]===void 0&&(e.interleavedBuffers[this.data.uuid]=this.data.toJSON(e)),{isInterleavedBufferAttribute:!0,itemSize:this.itemSize,data:this.data.uuid,offset:this.offset,normalized:this.normalized}}_denormalize(e){let t=this._normalizationScale;return t!==void 0?Math.max(e/t,-1):xd(e,this.data.array)}_normalize(e){let t=this._normalizationScale;return t!==void 0?Math.round(e*t):vd(e,this.data.array)}},yf=new U,Xb=new U,jb=new Mt,Gi=class{constructor(e=new U(1,0,0),t=0){this.isPlane=!0,this.normal=e,this.constant=t}set(e,t){return this.normal.copy(e),this.constant=t,this}setComponents(e,t,n,s){return this.normal.set(e,t,n),this.constant=s,this}setFromNormalAndCoplanarPoint(e,t){return this.normal.copy(e),this.constant=-t.dot(this.normal),this}setFromCoplanarPoints(e,t,n){let s=yf.subVectors(n,t).cross(Xb.subVectors(e,t)).normalize();return this.setFromNormalAndCoplanarPoint(s,e),this}copy(e){return this.normal.copy(e.normal),this.constant=e.constant,this}normalize(){let e=1/this.normal.length();return this.normal.multiplyScalar(e),this.constant*=e,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(e){return this.normal.dot(e)+this.constant}distanceToSphere(e){return this.distanceToPoint(e.center)-e.radius}projectPoint(e,t){return t.copy(e).addScaledVector(this.normal,-this.distanceToPoint(e))}intersectLine(e,t,n=!0){let s=e.delta(yf),r=this.normal.dot(s);if(r===0)return this.distanceToPoint(e.start)===0?t.copy(e.start):null;let a=-(e.start.dot(this.normal)+this.constant)/r;return n===!0&&(a<0||a>1)?null:t.copy(e.start).addScaledVector(s,a)}intersectsLine(e){let t=this.distanceToPoint(e.start),n=this.distanceToPoint(e.end);return t<0&&n>0||n<0&&t>0}intersectsBox(e){return e.intersectsPlane(this)}intersectsSphere(e){return e.intersectsPlane(this)}coplanarPoint(e){return e.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(e,t){let n=t||jb.getNormalMatrix(e),s=this.coplanarPoint(yf).applyMatrix4(e),r=this.normal.applyMatrix3(n).normalize();return this.constant=-s.dot(r),this}translate(e){return this.constant-=e.dot(this.normal),this}equals(e){return e.normal.equals(this.normal)&&e.constant===this.constant}clone(){return new this.constructor().copy(this)}toJSON(){return{normal:this.normal.toArray(),constant:this.constant}}fromJSON(e){return this.normal.fromArray(e.normal),this.constant=e.constant,this}},Kb=0,Si=class extends Es{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:Kb++}),this.uuid=Ds(),this.name="",this.type="Material",this.blending=Vo,this.side=Is,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=Kf,this.blendDst=Yf,this.blendEquation=Aa,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new at(0,0,0),this.blendAlpha=0,this.depthFunc=To,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=ym,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=dh,this.stencilZFail=dh,this.stencilZPass=dh,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(e){this._alphaTest>0!=e>0&&this.version++,this._alphaTest=e}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(e){if(e!==void 0)for(let t in e){let n=e[t];if(n===void 0){dt(`Material: parameter '${t}' has value of undefined.`);continue}let s=this[t];if(s===void 0){dt(`Material: '${t}' is not a property of THREE.${this.type}.`);continue}s&&s.isColor?s.set(n):s&&s.isVector2&&n&&n.isVector2||s&&s.isEuler&&n&&n.isEuler||s&&s.isVector3&&n&&n.isVector3?s.copy(n):this[t]=n}}toJSON(e){let t=e===void 0||typeof e=="string";t&&(e={textures:{},images:{}});let n={metadata:{version:4.7,type:"Material",generator:"Material.toJSON"}};n.uuid=this.uuid,n.type=this.type,n.blending=this.blending,n.side=this.side,n.shadowSide=this.shadowSide,n.vertexColors=this.vertexColors,n.opacity=this.opacity,n.transparent=this.transparent,n.blendSrc=this.blendSrc,n.blendDst=this.blendDst,n.blendEquation=this.blendEquation,n.blendSrcAlpha=this.blendSrcAlpha,n.blendDstAlpha=this.blendDstAlpha,n.blendEquationAlpha=this.blendEquationAlpha,n.blendColor=this.blendColor.getHex(),n.blendAlpha=this.blendAlpha,n.depthFunc=this.depthFunc,n.depthTest=this.depthTest,n.depthWrite=this.depthWrite,n.colorWrite=this.colorWrite,n.clipIntersection=this.clipIntersection,n.clipShadows=this.clipShadows,n.stencilWriteMask=this.stencilWriteMask,n.stencilFunc=this.stencilFunc,n.stencilRef=this.stencilRef,n.stencilFuncMask=this.stencilFuncMask,n.stencilFail=this.stencilFail,n.stencilZFail=this.stencilZFail,n.stencilZPass=this.stencilZPass,n.stencilWrite=this.stencilWrite,n.polygonOffset=this.polygonOffset,n.polygonOffsetFactor=this.polygonOffsetFactor,n.polygonOffsetUnits=this.polygonOffsetUnits,n.dithering=this.dithering,n.alphaTest=this.alphaTest,n.alphaHash=this.alphaHash,n.alphaToCoverage=this.alphaToCoverage,n.premultipliedAlpha=this.premultipliedAlpha,n.forceSinglePass=this.forceSinglePass,n.allowOverride=this.allowOverride,n.visible=this.visible,n.toneMapped=this.toneMapped,n.name=this.name,this.color&&this.color.isColor&&(n.color=this.color.getHex()),this.roughness!==void 0&&(n.roughness=this.roughness),this.metalness!==void 0&&(n.metalness=this.metalness),this.sheen!==void 0&&(n.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(n.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(n.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(n.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&(n.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(n.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(n.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(n.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(n.shininess=this.shininess),this.clearcoat!==void 0&&(n.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(n.clearcoatRoughness=this.clearcoatRoughness),this.diffuseRoughness!==void 0&&(n.diffuseRoughness=this.diffuseRoughness),this.diffuseRoughnessMap&&this.diffuseRoughnessMap.isTexture&&(n.diffuseRoughnessMap=this.diffuseRoughnessMap.toJSON(e).uuid),this.clearcoatMap&&this.clearcoatMap.isTexture&&(n.clearcoatMap=this.clearcoatMap.toJSON(e).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(n.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(e).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(n.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(e).uuid,n.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.sheenColorMap&&this.sheenColorMap.isTexture&&(n.sheenColorMap=this.sheenColorMap.toJSON(e).uuid),this.sheenRoughnessMap&&this.sheenRoughnessMap.isTexture&&(n.sheenRoughnessMap=this.sheenRoughnessMap.toJSON(e).uuid),this.dispersion!==void 0&&(n.dispersion=this.dispersion),this.retroreflectivity!==void 0&&(n.retroreflectivity=this.retroreflectivity),this.iridescence!==void 0&&(n.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(n.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessMinimum!==void 0&&(n.iridescenceThicknessMinimum=this.iridescenceThicknessMinimum),this.iridescenceThicknessMaximum!==void 0&&(n.iridescenceThicknessMaximum=this.iridescenceThicknessMaximum),this.iridescenceMap&&this.iridescenceMap.isTexture&&(n.iridescenceMap=this.iridescenceMap.toJSON(e).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(n.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(e).uuid),this.anisotropy!==void 0&&(n.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(n.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(n.anisotropyMap=this.anisotropyMap.toJSON(e).uuid),this.map&&this.map.isTexture&&(n.map=this.map.toJSON(e).uuid),this.matcap&&this.matcap.isTexture&&(n.matcap=this.matcap.toJSON(e).uuid),this.alphaMap&&this.alphaMap.isTexture&&(n.alphaMap=this.alphaMap.toJSON(e).uuid),this.lightMap&&this.lightMap.isTexture&&(n.lightMap=this.lightMap.toJSON(e).uuid,n.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(n.aoMap=this.aoMap.toJSON(e).uuid,n.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(n.bumpMap=this.bumpMap.toJSON(e).uuid,n.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(n.normalMap=this.normalMap.toJSON(e).uuid,n.normalMapType=this.normalMapType,n.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(n.displacementMap=this.displacementMap.toJSON(e).uuid,n.displacementScale=this.displacementScale,n.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(n.roughnessMap=this.roughnessMap.toJSON(e).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(n.metalnessMap=this.metalnessMap.toJSON(e).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(n.emissiveMap=this.emissiveMap.toJSON(e).uuid),this.specularMap&&this.specularMap.isTexture&&(n.specularMap=this.specularMap.toJSON(e).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(n.specularIntensityMap=this.specularIntensityMap.toJSON(e).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(n.specularColorMap=this.specularColorMap.toJSON(e).uuid),this.envMap&&this.envMap.isTexture&&(n.envMap=this.envMap.toJSON(e).uuid,this.combine!==void 0&&(n.combine=this.combine)),this.envMapRotation!==void 0&&(n.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(n.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(n.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(n.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(n.gradientMap=this.gradientMap.toJSON(e).uuid),this.transmission!==void 0&&(n.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(n.transmissionMap=this.transmissionMap.toJSON(e).uuid),this.thickness!==void 0&&(n.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(n.thicknessMap=this.thicknessMap.toJSON(e).uuid),this.attenuationDistance!==void 0&&(n.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(n.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(n.size=this.size),this.sizeAttenuation!==void 0&&(n.sizeAttenuation=this.sizeAttenuation),Array.isArray(this.clippingPlanes)&&this.clippingPlanes.length>0&&(n.clippingPlanes=this.clippingPlanes.map(r=>r.toJSON())),this.rotation!==void 0&&(n.rotation=this.rotation),this.depthPacking!==void 0&&(n.depthPacking=this.depthPacking),this.linewidth!==void 0&&(n.linewidth=this.linewidth),this.linecap!==void 0&&(n.linecap=this.linecap),this.linejoin!==void 0&&(n.linejoin=this.linejoin),this.dashSize!==void 0&&(n.dashSize=this.dashSize),this.gapSize!==void 0&&(n.gapSize=this.gapSize),this.scale!==void 0&&(n.scale=this.scale),this.wireframe!==void 0&&(n.wireframe=this.wireframe),this.wireframeLinewidth!==void 0&&(n.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!==void 0&&(n.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!==void 0&&(n.wireframeLinejoin=this.wireframeLinejoin),this.flatShading!==void 0&&(n.flatShading=this.flatShading),this.fog!==void 0&&(n.fog=this.fog),Object.keys(this.userData).length>0&&(n.userData=this.userData);function s(r){let a=[];for(let o in r){let c=r[o];delete c.metadata,a.push(c)}return a}if(t){let r=s(e.textures),a=s(e.images);r.length>0&&(n.textures=r),a.length>0&&(n.images=a)}return n}fromJSON(e,t){if(e.uuid!==void 0&&(this.uuid=e.uuid),e.name!==void 0&&(this.name=e.name),e.color!==void 0&&this.color!==void 0&&this.color.setHex(e.color),e.roughness!==void 0&&(this.roughness=e.roughness),e.metalness!==void 0&&(this.metalness=e.metalness),e.sheen!==void 0&&(this.sheen=e.sheen),e.sheenColor!==void 0&&(this.sheenColor=new at().setHex(e.sheenColor)),e.sheenRoughness!==void 0&&(this.sheenRoughness=e.sheenRoughness),e.emissive!==void 0&&this.emissive!==void 0&&this.emissive.setHex(e.emissive),e.specular!==void 0&&this.specular!==void 0&&this.specular.setHex(e.specular),e.specularIntensity!==void 0&&(this.specularIntensity=e.specularIntensity),e.specularColor!==void 0&&this.specularColor!==void 0&&this.specularColor.setHex(e.specularColor),e.shininess!==void 0&&(this.shininess=e.shininess),e.clearcoat!==void 0&&(this.clearcoat=e.clearcoat),e.clearcoatRoughness!==void 0&&(this.clearcoatRoughness=e.clearcoatRoughness),e.diffuseRoughness!==void 0&&(this.diffuseRoughness=e.diffuseRoughness),e.dispersion!==void 0&&(this.dispersion=e.dispersion),e.retroreflectivity!==void 0&&(this.retroreflectivity=e.retroreflectivity),e.iridescence!==void 0&&(this.iridescence=e.iridescence),e.iridescenceIOR!==void 0&&(this.iridescenceIOR=e.iridescenceIOR),e.iridescenceThicknessMinimum!==void 0&&(this.iridescenceThicknessMinimum=e.iridescenceThicknessMinimum),e.iridescenceThicknessMaximum!==void 0&&(this.iridescenceThicknessMaximum=e.iridescenceThicknessMaximum),e.iridescenceThicknessRange!==void 0&&(this.iridescenceThicknessMinimum=e.iridescenceThicknessRange[0],this.iridescenceThicknessMaximum=e.iridescenceThicknessRange[1]),e.transmission!==void 0&&(this.transmission=e.transmission),e.thickness!==void 0&&(this.thickness=e.thickness),e.attenuationDistance!==void 0&&(this.attenuationDistance=e.attenuationDistance),e.attenuationColor!==void 0&&this.attenuationColor!==void 0&&this.attenuationColor.setHex(e.attenuationColor),e.anisotropy!==void 0&&(this.anisotropy=e.anisotropy),e.anisotropyRotation!==void 0&&(this.anisotropyRotation=e.anisotropyRotation),e.fog!==void 0&&(this.fog=e.fog),e.flatShading!==void 0&&(this.flatShading=e.flatShading),e.blending!==void 0&&(this.blending=e.blending),e.combine!==void 0&&(this.combine=e.combine),e.side!==void 0&&(this.side=e.side),e.shadowSide!==void 0&&(this.shadowSide=e.shadowSide),e.opacity!==void 0&&(this.opacity=e.opacity),e.transparent!==void 0&&(this.transparent=e.transparent),e.alphaTest!==void 0&&(this.alphaTest=e.alphaTest),e.alphaHash!==void 0&&(this.alphaHash=e.alphaHash),e.depthFunc!==void 0&&(this.depthFunc=e.depthFunc),e.depthTest!==void 0&&(this.depthTest=e.depthTest),e.depthWrite!==void 0&&(this.depthWrite=e.depthWrite),e.colorWrite!==void 0&&(this.colorWrite=e.colorWrite),e.clippingPlanes!==void 0&&(this.clippingPlanes=e.clippingPlanes.map(n=>new Gi().fromJSON(n))),e.clipIntersection!==void 0&&(this.clipIntersection=e.clipIntersection),e.clipShadows!==void 0&&(this.clipShadows=e.clipShadows),e.depthPacking!==void 0&&(this.depthPacking=e.depthPacking),e.blendSrc!==void 0&&(this.blendSrc=e.blendSrc),e.blendDst!==void 0&&(this.blendDst=e.blendDst),e.blendEquation!==void 0&&(this.blendEquation=e.blendEquation),e.blendSrcAlpha!==void 0&&(this.blendSrcAlpha=e.blendSrcAlpha),e.blendDstAlpha!==void 0&&(this.blendDstAlpha=e.blendDstAlpha),e.blendEquationAlpha!==void 0&&(this.blendEquationAlpha=e.blendEquationAlpha),e.blendColor!==void 0&&this.blendColor!==void 0&&this.blendColor.setHex(e.blendColor),e.blendAlpha!==void 0&&(this.blendAlpha=e.blendAlpha),e.stencilWriteMask!==void 0&&(this.stencilWriteMask=e.stencilWriteMask),e.stencilFunc!==void 0&&(this.stencilFunc=e.stencilFunc),e.stencilRef!==void 0&&(this.stencilRef=e.stencilRef),e.stencilFuncMask!==void 0&&(this.stencilFuncMask=e.stencilFuncMask),e.stencilFail!==void 0&&(this.stencilFail=e.stencilFail),e.stencilZFail!==void 0&&(this.stencilZFail=e.stencilZFail),e.stencilZPass!==void 0&&(this.stencilZPass=e.stencilZPass),e.stencilWrite!==void 0&&(this.stencilWrite=e.stencilWrite),e.wireframe!==void 0&&(this.wireframe=e.wireframe),e.wireframeLinewidth!==void 0&&(this.wireframeLinewidth=e.wireframeLinewidth),e.wireframeLinecap!==void 0&&(this.wireframeLinecap=e.wireframeLinecap),e.wireframeLinejoin!==void 0&&(this.wireframeLinejoin=e.wireframeLinejoin),e.rotation!==void 0&&(this.rotation=e.rotation),e.linewidth!==void 0&&(this.linewidth=e.linewidth),e.linecap!==void 0&&(this.linecap=e.linecap),e.linejoin!==void 0&&(this.linejoin=e.linejoin),e.dashSize!==void 0&&(this.dashSize=e.dashSize),e.gapSize!==void 0&&(this.gapSize=e.gapSize),e.scale!==void 0&&(this.scale=e.scale),e.polygonOffset!==void 0&&(this.polygonOffset=e.polygonOffset),e.polygonOffsetFactor!==void 0&&(this.polygonOffsetFactor=e.polygonOffsetFactor),e.polygonOffsetUnits!==void 0&&(this.polygonOffsetUnits=e.polygonOffsetUnits),e.dithering!==void 0&&(this.dithering=e.dithering),e.alphaToCoverage!==void 0&&(this.alphaToCoverage=e.alphaToCoverage),e.premultipliedAlpha!==void 0&&(this.premultipliedAlpha=e.premultipliedAlpha),e.forceSinglePass!==void 0&&(this.forceSinglePass=e.forceSinglePass),e.allowOverride!==void 0&&(this.allowOverride=e.allowOverride),e.visible!==void 0&&(this.visible=e.visible),e.toneMapped!==void 0&&(this.toneMapped=e.toneMapped),e.userData!==void 0&&(this.userData=e.userData),e.vertexColors!==void 0&&(typeof e.vertexColors=="number"?this.vertexColors=e.vertexColors>0:this.vertexColors=e.vertexColors),e.size!==void 0&&(this.size=e.size),e.sizeAttenuation!==void 0&&(this.sizeAttenuation=e.sizeAttenuation),e.map!==void 0&&(this.map=t[e.map]||null),e.matcap!==void 0&&(this.matcap=t[e.matcap]||null),e.alphaMap!==void 0&&(this.alphaMap=t[e.alphaMap]||null),e.bumpMap!==void 0&&(this.bumpMap=t[e.bumpMap]||null),e.bumpScale!==void 0&&(this.bumpScale=e.bumpScale),e.normalMap!==void 0&&(this.normalMap=t[e.normalMap]||null),e.normalMapType!==void 0&&(this.normalMapType=e.normalMapType),e.normalScale!==void 0){let n=e.normalScale;Array.isArray(n)===!1&&(n=[n,n]),this.normalScale=new ut().fromArray(n)}return e.displacementMap!==void 0&&(this.displacementMap=t[e.displacementMap]||null),e.displacementScale!==void 0&&(this.displacementScale=e.displacementScale),e.displacementBias!==void 0&&(this.displacementBias=e.displacementBias),e.roughnessMap!==void 0&&(this.roughnessMap=t[e.roughnessMap]||null),e.metalnessMap!==void 0&&(this.metalnessMap=t[e.metalnessMap]||null),e.emissiveMap!==void 0&&(this.emissiveMap=t[e.emissiveMap]||null),e.emissiveIntensity!==void 0&&(this.emissiveIntensity=e.emissiveIntensity),e.specularMap!==void 0&&(this.specularMap=t[e.specularMap]||null),e.specularIntensityMap!==void 0&&(this.specularIntensityMap=t[e.specularIntensityMap]||null),e.specularColorMap!==void 0&&(this.specularColorMap=t[e.specularColorMap]||null),e.envMap!==void 0&&(this.envMap=t[e.envMap]||null),e.envMapRotation!==void 0&&this.envMapRotation.fromArray(e.envMapRotation),e.envMapIntensity!==void 0&&(this.envMapIntensity=e.envMapIntensity),e.reflectivity!==void 0&&(this.reflectivity=e.reflectivity),e.refractionRatio!==void 0&&(this.refractionRatio=e.refractionRatio),e.lightMap!==void 0&&(this.lightMap=t[e.lightMap]||null),e.lightMapIntensity!==void 0&&(this.lightMapIntensity=e.lightMapIntensity),e.aoMap!==void 0&&(this.aoMap=t[e.aoMap]||null),e.aoMapIntensity!==void 0&&(this.aoMapIntensity=e.aoMapIntensity),e.gradientMap!==void 0&&(this.gradientMap=t[e.gradientMap]||null),e.clearcoatMap!==void 0&&(this.clearcoatMap=t[e.clearcoatMap]||null),e.clearcoatRoughnessMap!==void 0&&(this.clearcoatRoughnessMap=t[e.clearcoatRoughnessMap]||null),e.clearcoatNormalMap!==void 0&&(this.clearcoatNormalMap=t[e.clearcoatNormalMap]||null),e.clearcoatNormalScale!==void 0&&(this.clearcoatNormalScale=new ut().fromArray(e.clearcoatNormalScale)),e.diffuseRoughnessMap!==void 0&&(this.diffuseRoughnessMap=t[e.diffuseRoughnessMap]||null),e.iridescenceMap!==void 0&&(this.iridescenceMap=t[e.iridescenceMap]||null),e.iridescenceThicknessMap!==void 0&&(this.iridescenceThicknessMap=t[e.iridescenceThicknessMap]||null),e.transmissionMap!==void 0&&(this.transmissionMap=t[e.transmissionMap]||null),e.thicknessMap!==void 0&&(this.thicknessMap=t[e.thicknessMap]||null),e.anisotropyMap!==void 0&&(this.anisotropyMap=t[e.anisotropyMap]||null),e.sheenColorMap!==void 0&&(this.sheenColorMap=t[e.sheenColorMap]||null),e.sheenRoughnessMap!==void 0&&(this.sheenRoughnessMap=t[e.sheenRoughnessMap]||null),this}clone(){return new this.constructor().copy(this)}copy(e){this.name=e.name,this.blending=e.blending,this.side=e.side,this.vertexColors=e.vertexColors,this.opacity=e.opacity,this.transparent=e.transparent,this.blendSrc=e.blendSrc,this.blendDst=e.blendDst,this.blendEquation=e.blendEquation,this.blendSrcAlpha=e.blendSrcAlpha,this.blendDstAlpha=e.blendDstAlpha,this.blendEquationAlpha=e.blendEquationAlpha,this.blendColor.copy(e.blendColor),this.blendAlpha=e.blendAlpha,this.depthFunc=e.depthFunc,this.depthTest=e.depthTest,this.depthWrite=e.depthWrite,this.stencilWriteMask=e.stencilWriteMask,this.stencilFunc=e.stencilFunc,this.stencilRef=e.stencilRef,this.stencilFuncMask=e.stencilFuncMask,this.stencilFail=e.stencilFail,this.stencilZFail=e.stencilZFail,this.stencilZPass=e.stencilZPass,this.stencilWrite=e.stencilWrite;let t=e.clippingPlanes,n=null;if(t!==null){let s=t.length;n=new Array(s);for(let r=0;r!==s;++r)n[r]=t[r].clone()}return this.clippingPlanes=n,this.clipIntersection=e.clipIntersection,this.clipShadows=e.clipShadows,this.shadowSide=e.shadowSide,this.colorWrite=e.colorWrite,this.precision=e.precision,this.polygonOffset=e.polygonOffset,this.polygonOffsetFactor=e.polygonOffsetFactor,this.polygonOffsetUnits=e.polygonOffsetUnits,this.dithering=e.dithering,this.alphaTest=e.alphaTest,this.alphaHash=e.alphaHash,this.alphaToCoverage=e.alphaToCoverage,this.premultipliedAlpha=e.premultipliedAlpha,this.forceSinglePass=e.forceSinglePass,this.allowOverride=e.allowOverride,this.visible=e.visible,this.toneMapped=e.toneMapped,this.userData=JSON.parse(JSON.stringify(e.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(e){e===!0&&this.version++}},Lo=class extends Si{constructor(e){super(),this.isSpriteMaterial=!0,this.type="SpriteMaterial",this.color=new at(16777215),this.map=null,this.alphaMap=null,this.rotation=0,this.sizeAttenuation=!0,this.transparent=!0,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.alphaMap=e.alphaMap,this.rotation=e.rotation,this.sizeAttenuation=e.sizeAttenuation,this.fog=e.fog,this}},bo,vc=new U,xo=new U,vo=new U,_o=new ut,_c=new ut,Dm=new $e,ql=new U,yc=new U,Xl=new U,xp=new ut,Mf=new ut,vp=new ut,Dc=class extends gn{constructor(e=new Lo){if(super(),this.isSprite=!0,this.type="Sprite",bo===void 0){bo=new Jt;let t=new Float32Array([-.5,-.5,0,0,0,.5,-.5,0,1,0,.5,.5,0,1,1,-.5,.5,0,0,1]),n=new va(t,5);bo.setIndex([0,1,2,0,2,3]),bo.setAttribute("position",new kr(n,3,0,!1)),bo.setAttribute("uv",new kr(n,2,3,!1))}this.geometry=bo,this.material=e,this.center=new ut(.5,.5),this.count=1}intersectsFrustum(e){return e.intersectsSprite(this)}raycast(e,t){e.camera===null&&wt('Sprite: "Raycaster.camera" needs to be set in order to raycast against sprites.'),xo.setFromMatrixScale(this.matrixWorld),Dm.copy(e.camera.matrixWorld),this.modelViewMatrix.multiplyMatrices(e.camera.matrixWorldInverse,this.matrixWorld),vo.setFromMatrixPosition(this.modelViewMatrix),e.camera.isPerspectiveCamera&&this.material.sizeAttenuation===!1&&xo.multiplyScalar(-vo.z);let n=this.material.rotation,s,r;n!==0&&(r=Math.cos(n),s=Math.sin(n));let a=this.center;jl(ql.set(-.5,-.5,0),vo,a,xo,s,r),jl(yc.set(.5,-.5,0),vo,a,xo,s,r),jl(Xl.set(.5,.5,0),vo,a,xo,s,r),xp.set(0,0),Mf.set(1,0),vp.set(1,1);let o=e.ray.intersectTriangle(ql,yc,Xl,!1,vc);if(o===null&&(jl(yc.set(-.5,.5,0),vo,a,xo,s,r),Mf.set(0,1),o=e.ray.intersectTriangle(ql,Xl,yc,!1,vc),o===null))return;let c=e.ray.origin.distanceTo(vc);c<e.near||c>e.far||t.push({distance:c,point:vc.clone(),uv:nr.getInterpolation(vc,ql,yc,Xl,xp,Mf,vp,new ut),face:null,object:this})}copy(e,t){return super.copy(e,t),e.center!==void 0&&this.center.copy(e.center),this.material=e.material,this}toJSON(e){let t=super.toJSON(e);return t.object.center=this.center.toArray(),t}};function jl(i,e,t,n,s,r){_o.subVectors(i,t).addScalar(.5).multiply(n),s!==void 0?(_c.x=r*_o.x-s*_o.y,_c.y=s*_o.x+r*_o.y):_c.copy(_o),i.copy(e),i.x+=_c.x,i.y+=_c.y,i.applyMatrix4(Dm)}var er=new U,Sf=new U,Kl=new U,Yl=new U,_a=class{constructor(e=new U,t=new U(0,0,-1)){this.origin=e,this.direction=t}set(e,t){return this.origin.copy(e),this.direction.copy(t),this}copy(e){return this.origin.copy(e.origin),this.direction.copy(e.direction),this}at(e,t){return t.copy(this.origin).addScaledVector(this.direction,e)}lookAt(e){return this.direction.copy(e).sub(this.origin).normalize(),this}recast(e){return this.origin.copy(this.at(e,er)),this}closestPointToPoint(e,t){t.subVectors(e,this.origin);let n=t.dot(this.direction);return n<0?t.copy(this.origin):t.copy(this.origin).addScaledVector(this.direction,n)}distanceToPoint(e){return Math.sqrt(this.distanceSqToPoint(e))}distanceSqToPoint(e){let t=er.subVectors(e,this.origin).dot(this.direction);return t<0?this.origin.distanceToSquared(e):(er.copy(this.origin).addScaledVector(this.direction,t),er.distanceToSquared(e))}distanceSqToSegment(e,t,n,s){Sf.copy(e).add(t).multiplyScalar(.5),Kl.copy(t).sub(e).normalize(),Yl.copy(this.origin).sub(Sf);let r=e.distanceTo(t)*.5,a=-this.direction.dot(Kl),o=Yl.dot(this.direction),c=-Yl.dot(Kl),l=Yl.lengthSq(),h=Math.abs(1-a*a),u,f,d,m;if(h>0)if(u=a*c-o,f=a*o-c,m=r*h,u>=0)if(f>=-m)if(f<=m){let x=1/h;u*=x,f*=x,d=u*(u+a*f+2*o)+f*(a*u+f+2*c)+l}else f=r,u=Math.max(0,-(a*f+o)),d=-u*u+f*(f+2*c)+l;else f=-r,u=Math.max(0,-(a*f+o)),d=-u*u+f*(f+2*c)+l;else f<=-m?(u=Math.max(0,-(-a*r+o)),f=u>0?-r:Math.min(Math.max(-r,-c),r),d=-u*u+f*(f+2*c)+l):f<=m?(u=0,f=Math.min(Math.max(-r,-c),r),d=f*(f+2*c)+l):(u=Math.max(0,-(a*r+o)),f=u>0?r:Math.min(Math.max(-r,-c),r),d=-u*u+f*(f+2*c)+l);else f=a>0?-r:r,u=Math.max(0,-(a*f+o)),d=-u*u+f*(f+2*c)+l;return n&&n.copy(this.origin).addScaledVector(this.direction,u),s&&s.copy(Sf).addScaledVector(Kl,f),d}intersectSphere(e,t){if(e.radius<0)return null;er.subVectors(e.center,this.origin);let n=er.dot(this.direction),s=er.dot(er)-n*n,r=e.radius*e.radius;if(s>r)return null;let a=Math.sqrt(r-s),o=n-a,c=n+a;return c<0?null:o<0?this.at(c,t):this.at(o,t)}intersectsSphere(e){return e.radius<0?!1:this.distanceSqToPoint(e.center)<=e.radius*e.radius}distanceToPlane(e){let t=e.normal.dot(this.direction);if(t===0)return e.distanceToPoint(this.origin)===0?0:null;let n=-(this.origin.dot(e.normal)+e.constant)/t;return n>=0?n:null}intersectPlane(e,t){let n=this.distanceToPlane(e);return n===null?null:this.at(n,t)}intersectsPlane(e){let t=e.distanceToPoint(this.origin);return t===0||e.normal.dot(this.direction)*t<0}intersectBox(e,t){let n,s,r,a,o,c,l=1/this.direction.x,h=1/this.direction.y,u=1/this.direction.z,f=this.origin;return l>=0?(n=(e.min.x-f.x)*l,s=(e.max.x-f.x)*l):(n=(e.max.x-f.x)*l,s=(e.min.x-f.x)*l),h>=0?(r=(e.min.y-f.y)*h,a=(e.max.y-f.y)*h):(r=(e.max.y-f.y)*h,a=(e.min.y-f.y)*h),n>a||r>s||((r>n||isNaN(n))&&(n=r),(a<s||isNaN(s))&&(s=a),u>=0?(o=(e.min.z-f.z)*u,c=(e.max.z-f.z)*u):(o=(e.max.z-f.z)*u,c=(e.min.z-f.z)*u),n>c||o>s)||((o>n||n!==n)&&(n=o),(c<s||s!==s)&&(s=c),s<0)?null:this.at(n>=0?n:s,t)}intersectsBox(e){return this.intersectBox(e,er)!==null}intersectTriangle(e,t,n,s,r){let a=this.origin,o=this.direction,c=o.x,l=o.y,h=o.z,u=e.x-a.x,f=e.y-a.y,d=e.z-a.z,m=t.x-a.x,x=t.y-a.y,g=t.z-a.z,p=n.x-a.x,b=n.y-a.y,y=n.z-a.z,_=Math.abs(c),S=Math.abs(l),T=Math.abs(h),v,w,F,P,O,k,Y,L,H,Q,Z,ye;if(_>=S&&_>=T?(F=c,k=u,H=m,ye=p,c>=0?(v=l,w=h,P=f,O=d,Y=x,L=g,Q=b,Z=y):(v=h,w=l,P=d,O=f,Y=g,L=x,Q=y,Z=b)):S>=T?(F=l,k=f,H=x,ye=b,l>=0?(v=h,w=c,P=d,O=u,Y=g,L=m,Q=y,Z=p):(v=c,w=h,P=u,O=d,Y=m,L=g,Q=p,Z=y)):(F=h,k=d,H=g,ye=y,h>=0?(v=c,w=l,P=u,O=f,Y=m,L=x,Q=p,Z=b):(v=l,w=c,P=f,O=u,Y=x,L=m,Q=b,Z=p)),F===0)return null;let q=v/F,ae=w/F,be=1/F,He=P-q*k,et=O-ae*k,te=Y-q*H,Ae=L-ae*H,ve=Q-q*ye,Ye=Z-ae*ye,N=ve*Ae-Ye*te,K=He*Ye-et*ve,ce=te*et-Ae*He;if(s){if(N<0||K<0||ce<0)return null}else if((N<0||K<0||ce<0)&&(N>0||K>0||ce>0))return null;let he=N+K+ce;if(he===0)return null;let we=be*(N*k+K*H+ce*ye);return(he>0?we<0:we>0)?null:this.at(we/he,r)}applyMatrix4(e){return this.origin.applyMatrix4(e),this.direction.transformDirection(e),this}equals(e){return e.origin.equals(this.origin)&&e.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}},Ci=class extends Si{constructor(e){super(),this.isMeshBasicMaterial=!0,this.type="MeshBasicMaterial",this.color=new at(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new Vi,this.combine=Jf,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.fog=e.fog,this}},_p=new $e,fa=new _a,Jl=new In,yp=new U,Zl=new U,$l=new U,Ql=new U,wf=new U,eh=new U,Mp=new U,th=new U,kt=class extends gn{constructor(e=new Jt,t=new Ci){super(),this.isMesh=!0,this.type="Mesh",this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.count=1,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),e.morphTargetInfluences!==void 0?this.morphTargetInfluences=e.morphTargetInfluences.slice():this.morphTargetInfluences=void 0,e.morphTargetDictionary!==void 0?this.morphTargetDictionary=Object.assign({},e.morphTargetDictionary):this.morphTargetDictionary=void 0,this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}updateMorphTargets(){let t=this.geometry.morphAttributes,n=Object.keys(t);if(n.length>0){let s=t[n[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,a=s.length;r<a;r++){let o=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[o]=r}}}}getVertexPosition(e,t){let n=this.geometry,s=n.attributes.position,r=n.morphAttributes.position,a=n.morphTargetsRelative;t.fromBufferAttribute(s,e);let o=this.morphTargetInfluences;if(r&&o){eh.set(0,0,0);for(let c=0,l=r.length;c<l;c++){let h=o[c],u=r[c];h!==0&&(wf.fromBufferAttribute(u,e),a?eh.addScaledVector(wf,h):eh.addScaledVector(wf.sub(t),h))}t.add(eh)}return t}intersectsFrustum(e){return e.intersectsObject(this)}raycast(e,t){let n=this.geometry,s=this.material,r=this.matrixWorld;s!==void 0&&(n.boundingSphere===null&&n.computeBoundingSphere(),Jl.copy(n.boundingSphere),Jl.applyMatrix4(r),fa.copy(e.ray).recast(e.near),!(Jl.containsPoint(fa.origin)===!1&&(fa.intersectSphere(Jl,yp)===null||fa.origin.distanceToSquared(yp)>(e.far-e.near)**2))&&(_p.copy(r).invert(),fa.copy(e.ray).applyMatrix4(_p),!(n.boundingBox!==null&&fa.intersectsBox(n.boundingBox)===!1)&&this._computeIntersections(e,t,fa)))}_computeIntersections(e,t,n){let s,r=this.geometry,a=this.material,o=r.index,c=r.attributes.position,l=r.attributes.uv,h=r.attributes.uv1,u=r.attributes.normal,f=r.groups,d=r.drawRange;if(o!==null)if(Array.isArray(a))for(let m=0,x=f.length;m<x;m++){let g=f[m],p=a[g.materialIndex],b=Math.max(g.start,d.start),y=Math.min(o.count,Math.min(g.start+g.count,d.start+d.count));for(let _=b,S=y;_<S;_+=3){let T=o.getX(_),v=o.getX(_+1),w=o.getX(_+2);s=nh(this,p,e,n,l,h,u,T,v,w),s&&(s.faceIndex=Math.floor(_/3),s.face.materialIndex=g.materialIndex,t.push(s))}}else{let m=Math.max(0,d.start),x=Math.min(o.count,d.start+d.count);for(let g=m,p=x;g<p;g+=3){let b=o.getX(g),y=o.getX(g+1),_=o.getX(g+2);s=nh(this,a,e,n,l,h,u,b,y,_),s&&(s.faceIndex=Math.floor(g/3),t.push(s))}}else if(c!==void 0)if(Array.isArray(a))for(let m=0,x=f.length;m<x;m++){let g=f[m],p=a[g.materialIndex],b=Math.max(g.start,d.start),y=Math.min(c.count,Math.min(g.start+g.count,d.start+d.count));for(let _=b,S=y;_<S;_+=3){let T=_,v=_+1,w=_+2;s=nh(this,p,e,n,l,h,u,T,v,w),s&&(s.faceIndex=Math.floor(_/3),s.face.materialIndex=g.materialIndex,t.push(s))}}else{let m=Math.max(0,d.start),x=Math.min(c.count,d.start+d.count);for(let g=m,p=x;g<p;g+=3){let b=g,y=g+1,_=g+2;s=nh(this,a,e,n,l,h,u,b,y,_),s&&(s.faceIndex=Math.floor(g/3),t.push(s))}}}};function Yb(i,e,t,n,s,r,a,o){let c;if(e.side===ti?c=n.intersectTriangle(a,r,s,!0,o):c=n.intersectTriangle(s,r,a,e.side===Is,o),c===null)return null;th.copy(o),th.applyMatrix4(i.matrixWorld);let l=t.ray.origin.distanceTo(th);return l<t.near||l>t.far?null:{distance:l,point:th.clone(),object:i}}function nh(i,e,t,n,s,r,a,o,c,l){i.getVertexPosition(o,Zl),i.getVertexPosition(c,$l),i.getVertexPosition(l,Ql);let h=Yb(i,e,t,n,Zl,$l,Ql,Mp);if(h){let u=new U;nr.getBarycoord(Mp,Zl,$l,Ql,u),s&&(h.uv=nr.getInterpolatedAttribute(s,o,c,l,u,new ut)),r&&(h.uv1=nr.getInterpolatedAttribute(r,o,c,l,u,new ut)),a&&(h.normal=nr.getInterpolatedAttribute(a,o,c,l,u,new U),h.normal.dot(n.direction)>0&&h.normal.multiplyScalar(-1));let f={a:o,b:c,c:l,normal:new U,materialIndex:0};nr.getNormal(Zl,$l,Ql,f.normal),h.face=f,h.barycoord=u}return h}var Mc=new Pt,Sp=new Pt,wp=new Pt,Jb=new Pt,Ep=new $e,ih=new U,Ef=new In,Tp=new $e,Tf=new _a,Lc=class extends kt{constructor(e,t){super(e,t),this.isSkinnedMesh=!0,this.type="SkinnedMesh",this.bindMode=Lf,this.bindMatrix=new $e,this.bindMatrixInverse=new $e,this.boundingBox=null,this.boundingSphere=null}computeBoundingBox(){let e=this.geometry;this.boundingBox===null&&(this.boundingBox=new Mi),this.boundingBox.makeEmpty();let t=e.getAttribute("position");for(let n=0;n<t.count;n++)this.getVertexPosition(n,ih),this.boundingBox.expandByPoint(ih)}computeBoundingSphere(){let e=this.geometry;this.boundingSphere===null&&(this.boundingSphere=new In),this.boundingSphere.makeEmpty();let t=e.getAttribute("position");for(let n=0;n<t.count;n++)this.getVertexPosition(n,ih),this.boundingSphere.expandByPoint(ih)}copy(e,t){return super.copy(e,t),this.bindMode=e.bindMode,this.bindMatrix.copy(e.bindMatrix),this.bindMatrixInverse.copy(e.bindMatrixInverse),this.skeleton=e.skeleton,this.boundingBox=e.boundingBox!==null?e.boundingBox.clone():null,this.boundingSphere=e.boundingSphere!==null?e.boundingSphere.clone():null,this}raycast(e,t){let n=this.material,s=this.matrixWorld;n!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),Ef.copy(this.boundingSphere),Ef.applyMatrix4(s),e.ray.intersectsSphere(Ef)!==!1&&(Tp.copy(s).invert(),Tf.copy(e.ray).applyMatrix4(Tp),!(this.boundingBox!==null&&Tf.intersectsBox(this.boundingBox)===!1)&&this._computeIntersections(e,t,Tf)))}getVertexPosition(e,t){return super.getVertexPosition(e,t),this.applyBoneTransform(e,t),t}bind(e,t){this.skeleton=e,t===void 0&&(this.updateMatrixWorld(!0),this.skeleton.calculateInverses(),t=this.matrixWorld),this.bindMatrix.copy(t),this.bindMatrixInverse.copy(t).invert()}pose(){this.skeleton.pose()}normalizeSkinWeights(){let e=new Pt,t=this.geometry.attributes.skinWeight;for(let n=0,s=t.count;n<s;n++){e.fromBufferAttribute(t,n);let r=1/e.manhattanLength();r!==1/0?e.multiplyScalar(r):e.set(1,0,0,0),t.setXYZW(n,e.x,e.y,e.z,e.w)}}updateMatrixWorld(e){super.updateMatrixWorld(e),this.bindMode===Lf?this.bindMatrixInverse.copy(this.matrixWorld).invert():this.bindMode===bm?this.bindMatrixInverse.copy(this.bindMatrix).invert():dt("SkinnedMesh: Unrecognized bindMode: "+this.bindMode)}applyBoneTransform(e,t){let n=this.skeleton,s=this.geometry;Sp.fromBufferAttribute(s.attributes.skinIndex,e),wp.fromBufferAttribute(s.attributes.skinWeight,e),t.isVector4?(Mc.copy(t),t.set(0,0,0,0)):(Mc.set(t.x,t.y,t.z,1),t.set(0,0,0)),Mc.applyMatrix4(this.bindMatrix);for(let r=0;r<4;r++){let a=wp.getComponent(r);if(a!==0){let o=Sp.getComponent(r);Ep.multiplyMatrices(n.bones[o].matrixWorld,n.boneInverses[o]),t.addScaledVector(Jb.copy(Mc).applyMatrix4(Ep),a)}}return t.isVector4&&(t.w=Mc.w),t.applyMatrix4(this.bindMatrixInverse)}},Fo=class extends gn{constructor(){super(),this.isBone=!0,this.type="Bone"}},hs=class extends Xn{constructor(e=null,t=1,n=1,s,r,a,o,c,l=nn,h=nn,u,f){super(null,a,o,c,l,h,s,r,u,f),this.isDataTexture=!0,this.image={data:e,width:t,height:n},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}},Ap=new $e,Zb=new $e,Fc=class i{constructor(e=[],t=[]){this.uuid=Ds(),this.bones=e.slice(0),this.boneInverses=t,this.boneMatrices=null,this.previousBoneMatrices=null,this.boneTexture=null,this.previousBoneTexture=null,this.init()}init(){let e=this.bones,t=this.boneInverses;if(this.boneMatrices=new Float32Array(e.length*16),t.length===0)this.calculateInverses();else if(e.length!==t.length){dt("Skeleton: Number of inverse bone matrices does not match amount of bones."),this.boneInverses=[];for(let n=0,s=this.bones.length;n<s;n++)this.boneInverses.push(new $e)}}calculateInverses(){this.boneInverses.length=0;for(let e=0,t=this.bones.length;e<t;e++){let n=new $e;this.bones[e]&&n.copy(this.bones[e].matrixWorld).invert(),this.boneInverses.push(n)}}pose(){for(let e=0,t=this.bones.length;e<t;e++){let n=this.bones[e];n&&n.matrixWorld.copy(this.boneInverses[e]).invert()}for(let e=0,t=this.bones.length;e<t;e++){let n=this.bones[e];n&&(n.parent&&n.parent.isBone?(n.matrix.copy(n.parent.matrixWorld).invert(),n.matrix.multiply(n.matrixWorld)):n.matrix.copy(n.matrixWorld),n.matrix.decompose(n.position,n.quaternion,n.scale))}}update(){let e=this.bones,t=this.boneInverses,n=this.boneMatrices,s=this.boneTexture;for(let r=0,a=e.length;r<a;r++){let o=e[r]?e[r].matrixWorld:Zb;Ap.multiplyMatrices(o,t[r]),Ap.toArray(n,r*16)}s!==null&&(s.needsUpdate=!0)}clone(){return new i(this.bones,this.boneInverses)}computeBoneTexture(){let e=Math.sqrt(this.bones.length*4);e=Math.ceil(e/4)*4,e=Math.max(e,4);let t=new Float32Array(e*e*4);t.set(this.boneMatrices);let n=new hs(t,e,e,bn,Wi);return n.needsUpdate=!0,this.boneMatrices=t,this.boneTexture=n,this}getBoneByName(e){for(let t=0,n=this.bones.length;t<n;t++){let s=this.bones[t];if(s.name===e)return s}}dispose(){this.boneTexture!==null&&(this.boneTexture.dispose(),this.boneTexture=null),this.previousBoneTexture!==null&&(this.previousBoneTexture.dispose(),this.previousBoneTexture=null)}fromJSON(e,t){this.uuid=e.uuid;for(let n=0,s=e.bones.length;n<s;n++){let r=e.bones[n],a=t[r];a===void 0&&(dt("Skeleton: No bone found with UUID:",r),a=new Fo),this.bones.push(a),this.boneInverses.push(new $e().fromArray(e.boneInverses[n]))}return this.init(),this}toJSON(){let e={metadata:{version:4.7,type:"Skeleton",generator:"Skeleton.toJSON"},bones:[],boneInverses:[]};e.uuid=this.uuid;let t=this.bones,n=this.boneInverses;for(let s=0,r=t.length;s<r;s++){let a=t[s];e.bones.push(a.uuid);let o=n[s];e.boneInverses.push(o.toArray())}return e}},us=class extends zt{constructor(e,t,n,s=1){super(e,t,n),this.isInstancedBufferAttribute=!0,this.meshPerAttribute=s}copy(e){return super.copy(e),this.meshPerAttribute=e.meshPerAttribute,this}toJSON(){let e=super.toJSON();return e.meshPerAttribute=this.meshPerAttribute,e.isInstancedBufferAttribute=!0,e}},yo=new $e,Rp=new $e,sh=[],Cp=new Mi,$b=new $e,Sc=new kt,wc=new In,fs=class extends kt{constructor(e,t,n){super(e,t),this.isInstancedMesh=!0,this.instanceMatrix=new us(new Float32Array(n*16),16),this.instanceColor=null,this.morphTexture=null,this.count=n,this.boundingBox=null,this.boundingSphere=null;for(let s=0;s<n;s++)this.setMatrixAt(s,$b)}computeBoundingBox(){let e=this.geometry,t=this.count;this.boundingBox===null&&(this.boundingBox=new Mi),e.boundingBox===null&&e.computeBoundingBox(),this.boundingBox.makeEmpty();for(let n=0;n<t;n++)this.getMatrixAt(n,yo),Cp.copy(e.boundingBox).applyMatrix4(yo),this.boundingBox.union(Cp)}computeBoundingSphere(){let e=this.geometry,t=this.count;this.boundingSphere===null&&(this.boundingSphere=new In),e.boundingSphere===null&&e.computeBoundingSphere(),this.boundingSphere.makeEmpty();for(let n=0;n<t;n++)this.getMatrixAt(n,yo),wc.copy(e.boundingSphere).applyMatrix4(yo),this.boundingSphere.union(wc)}copy(e,t){return super.copy(e,t),this.instanceMatrix.copy(e.instanceMatrix),this.morphTexture=e.morphTexture!==null?e.morphTexture.clone():null,this.instanceColor=e.instanceColor!==null?e.instanceColor.clone():null,this.count=e.count,this.boundingBox=e.boundingBox!==null?e.boundingBox.clone():null,this.boundingSphere=e.boundingSphere!==null?e.boundingSphere.clone():null,this}getColorAt(e,t){return this.instanceColor===null?t.setRGB(1,1,1):t.fromArray(this.instanceColor.array,e*3)}getMatrixAt(e,t){return t.fromArray(this.instanceMatrix.array,e*16)}getMorphAt(e,t){let n=t.morphTargetInfluences,s=this.morphTexture.source.data.data,r=n.length+1,a=e*r+1;for(let o=0;o<n.length;o++)n[o]=s[a+o]}raycast(e,t){let n=this.matrixWorld,s=this.count;if(Sc.geometry=this.geometry,Sc.material=this.material,Sc.material!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),wc.copy(this.boundingSphere),wc.applyMatrix4(n),e.ray.intersectsSphere(wc)!==!1))for(let r=0;r<s;r++){this.getMatrixAt(r,yo),Rp.multiplyMatrices(n,yo),Sc.matrixWorld=Rp,Sc.raycast(e,sh);for(let a=0,o=sh.length;a<o;a++){let c=sh[a];c.instanceId=r,c.object=this,t.push(c)}sh.length=0}}setColorAt(e,t){return this.instanceColor===null&&(this.instanceColor=new us(new Float32Array(this.instanceMatrix.count*3).fill(1),3)),t.toArray(this.instanceColor.array,e*3),this}setMatrixAt(e,t){return t.toArray(this.instanceMatrix.array,e*16),this}setMorphAt(e,t){let n=t.morphTargetInfluences,s=n.length+1;this.morphTexture===null&&(this.morphTexture=new hs(new Float32Array(s*this.count),s,this.count,jo,Wi));let r=this.morphTexture.source.data.data,a=0;for(let l=0;l<n.length;l++)a+=n[l];let o=this.geometry.morphTargetsRelative?1:1-a,c=s*e;return r[c]=o,r.set(n,c+1),this}updateMorphTargets(){}dispose(){super.dispose(),this.instanceMatrix.dispose(),this.instanceColor!==null&&this.instanceColor.dispose(),this.morphTexture!==null&&(this.morphTexture.dispose(),this.morphTexture=null)}},da=new In,Qb=new ut(.5,.5),rh=new U,ds=class{constructor(e=new Gi,t=new Gi,n=new Gi,s=new Gi,r=new Gi,a=new Gi){this.planes=[e,t,n,s,r,a]}set(e,t,n,s,r,a){let o=this.planes;return o[0].copy(e),o[1].copy(t),o[2].copy(n),o[3].copy(s),o[4].copy(r),o[5].copy(a),this}copy(e){let t=this.planes;for(let n=0;n<6;n++)t[n].copy(e.planes[n]);return this}setFromProjectionMatrix(e,t=Zi,n=!1){let s=this.planes,r=e.elements,a=r[0],o=r[1],c=r[2],l=r[3],h=r[4],u=r[5],f=r[6],d=r[7],m=r[8],x=r[9],g=r[10],p=r[11],b=r[12],y=r[13],_=r[14],S=r[15];if(s[0].setComponents(l-a,d-h,p-m,S-b).normalize(),s[1].setComponents(l+a,d+h,p+m,S+b).normalize(),s[2].setComponents(l+o,d+u,p+x,S+y).normalize(),s[3].setComponents(l-o,d-u,p-x,S-y).normalize(),n)s[4].setComponents(c,f,g,_).normalize(),s[5].setComponents(l-c,d-f,p-g,S-_).normalize();else if(s[4].setComponents(l-c,d-f,p-g,S-_).normalize(),t===Zi)s[5].setComponents(l+c,d+f,p+g,S+_).normalize();else if(t===Ro)s[5].setComponents(c,f,g,_).normalize();else throw new Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: "+t);return this}intersectsObject(e){if(e.boundingSphere!==void 0)e.boundingSphere===null&&e.computeBoundingSphere(),da.copy(e.boundingSphere).applyMatrix4(e.matrixWorld);else{let t=e.geometry;t.boundingSphere===null&&t.computeBoundingSphere(),da.copy(t.boundingSphere).applyMatrix4(e.matrixWorld)}return this.intersectsSphere(da)}intersectsSprite(e){da.center.set(0,0,0);let t=Qb.distanceTo(e.center);return da.radius=.7071067811865476+t,da.applyMatrix4(e.matrixWorld),this.intersectsSphere(da)}intersectsSphere(e){let t=this.planes,n=e.center,s=-e.radius;for(let r=0;r<6;r++)if(t[r].distanceToPoint(n)<s)return!1;return!0}intersectsBox(e){let t=this.planes;for(let n=0;n<6;n++){let s=t[n];if(rh.x=s.normal.x>0?e.max.x:e.min.x,rh.y=s.normal.y>0?e.max.y:e.min.y,rh.z=s.normal.z>0?e.max.z:e.min.z,s.distanceToPoint(rh)<0)return!1}return!0}containsPoint(e){let t=this.planes;for(let n=0;n<6;n++)if(t[n].distanceToPoint(e)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}},Pp=new $e,Sh=class i{constructor(){this.coordinateSystem=Zi,this._frustums=[],this._count=0}setFromArrayCamera(e){let t=e.cameras,n=this._frustums;for(let s=0;s<t.length;s++){let r=t[s];Pp.multiplyMatrices(r.projectionMatrix,r.matrixWorldInverse),n[s]===void 0&&(n[s]=new ds),n[s].setFromProjectionMatrix(Pp,r.coordinateSystem,r.reversedDepth)}return this._count=t.length,this}getFrustum(e){return this._frustums[e]}intersectsObject(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsObject(e))return!0;return!1}intersectsSprite(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsSprite(e))return!0;return!1}intersectsSphere(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsSphere(e))return!0;return!1}intersectsBox(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsBox(e))return!0;return!1}containsPoint(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].containsPoint(e))return!0;return!1}copy(e){this.coordinateSystem=e.coordinateSystem;let t=this._frustums,n=e._frustums;for(let s=0;s<e._count;s++)t[s]===void 0&&(t[s]=new ds),t[s].copy(n[s]);return this._count=e._count,this}clone(){return new i().copy(this)}};var No=class extends Si{constructor(e){super(),this.isLineBasicMaterial=!0,this.type="LineBasicMaterial",this.color=new at(16777215),this.map=null,this.linewidth=1,this.linecap="round",this.linejoin="round",this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.linewidth=e.linewidth,this.linecap=e.linecap,this.linejoin=e.linejoin,this.fog=e.fog,this}},wh=new U,Eh=new U,Ip=new $e,Ec=new _a,ah=new In,Af=new U,Dp=new U,ya=class extends gn{constructor(e=new Jt,t=new No){super(),this.isLine=!0,this.type="Line",this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),e.morphTargetInfluences!==void 0?this.morphTargetInfluences=e.morphTargetInfluences.slice():this.morphTargetInfluences=void 0,e.morphTargetDictionary!==void 0?this.morphTargetDictionary=Object.assign({},e.morphTargetDictionary):this.morphTargetDictionary=void 0,this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}computeLineDistances(){let e=this.geometry;if(e.index===null){let t=e.attributes.position,n=[0];for(let s=1,r=t.count;s<r;s++)wh.fromBufferAttribute(t,s-1),Eh.fromBufferAttribute(t,s),n[s]=n[s-1],n[s]+=wh.distanceTo(Eh);e.setAttribute("lineDistance",new Ot(n,1))}else dt("Line.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.");return this}intersectsFrustum(e){return e.intersectsObject(this)}raycast(e,t){let n=this.geometry,s=this.matrixWorld,r=e.params.Line.threshold,a=n.drawRange;if(n.boundingSphere===null&&n.computeBoundingSphere(),ah.copy(n.boundingSphere),ah.applyMatrix4(s),ah.radius+=r,e.ray.intersectsSphere(ah)===!1)return;Ip.copy(s).invert(),Ec.copy(e.ray).applyMatrix4(Ip);let o=r/((this.scale.x+this.scale.y+this.scale.z)/3),c=o*o,l=this.isLineSegments?2:1,h=n.index,f=n.attributes.position;if(h!==null){let d=Math.max(0,a.start),m=Math.min(h.count,a.start+a.count);for(let x=d,g=m-1;x<g;x+=l){let p=h.getX(x),b=h.getX(x+1),y=oh(this,e,Ec,c,p,b,x);y&&t.push(y)}if(this.isLineLoop){let x=h.getX(m-1),g=h.getX(d),p=oh(this,e,Ec,c,x,g,m-1);p&&t.push(p)}}else{let d=Math.max(0,a.start),m=Math.min(f.count,a.start+a.count);for(let x=d,g=m-1;x<g;x+=l){let p=oh(this,e,Ec,c,x,x+1,x);p&&t.push(p)}if(this.isLineLoop){let x=oh(this,e,Ec,c,m-1,d,m-1);x&&t.push(x)}}}updateMorphTargets(){let t=this.geometry.morphAttributes,n=Object.keys(t);if(n.length>0){let s=t[n[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,a=s.length;r<a;r++){let o=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[o]=r}}}}};function oh(i,e,t,n,s,r,a){let o=i.geometry.attributes.position;if(wh.fromBufferAttribute(o,s),Eh.fromBufferAttribute(o,r),t.distanceSqToSegment(wh,Eh,Af,Dp)>n)return;Af.applyMatrix4(i.matrixWorld);let l=e.ray.origin.distanceTo(Af);if(!(l<e.near||l>e.far))return{distance:l,point:Dp.clone().applyMatrix4(i.matrixWorld),index:a,face:null,faceIndex:null,barycoord:null,object:i}}var Lp=new U,Fp=new U,Nc=class extends ya{constructor(e,t){super(e,t),this.isLineSegments=!0,this.type="LineSegments"}computeLineDistances(){let e=this.geometry;if(e.index===null){let t=e.attributes.position,n=[];for(let s=0,r=t.count;s<r;s+=2)Lp.fromBufferAttribute(t,s),Fp.fromBufferAttribute(t,s+1),n[s]=s===0?0:n[s-1],n[s+1]=n[s]+Lp.distanceTo(Fp);e.setAttribute("lineDistance",new Ot(n,1))}else dt("LineSegments.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.");return this}},Uc=class extends ya{constructor(e,t){super(e,t),this.isLineLoop=!0,this.type="LineLoop"}},Uo=class extends Si{constructor(e){super(),this.isPointsMaterial=!0,this.type="PointsMaterial",this.color=new at(16777215),this.map=null,this.alphaMap=null,this.size=1,this.sizeAttenuation=!0,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.alphaMap=e.alphaMap,this.size=e.size,this.sizeAttenuation=e.sizeAttenuation,this.fog=e.fog,this}},Np=new $e,Bf=new _a,ch=new In,lh=new U,Ma=class extends gn{constructor(e=new Jt,t=new Uo){super(),this.isPoints=!0,this.type="Points",this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),e.morphTargetInfluences!==void 0?this.morphTargetInfluences=e.morphTargetInfluences.slice():this.morphTargetInfluences=void 0,e.morphTargetDictionary!==void 0?this.morphTargetDictionary=Object.assign({},e.morphTargetDictionary):this.morphTargetDictionary=void 0,this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}intersectsFrustum(e){return e.intersectsObject(this)}raycast(e,t){let n=this.geometry,s=this.matrixWorld,r=e.params.Points.threshold,a=n.drawRange;if(n.boundingSphere===null&&n.computeBoundingSphere(),ch.copy(n.boundingSphere),ch.applyMatrix4(s),ch.radius+=r,e.ray.intersectsSphere(ch)===!1)return;Np.copy(s).invert(),Bf.copy(e.ray).applyMatrix4(Np);let o=r/((this.scale.x+this.scale.y+this.scale.z)/3),c=o*o,l=n.index,u=n.attributes.position;if(l!==null){let f=Math.max(0,a.start),d=Math.min(l.count,a.start+a.count);for(let m=f,x=d;m<x;m++){let g=l.getX(m);lh.fromBufferAttribute(u,g),Up(lh,g,c,s,e,t,this)}}else{let f=Math.max(0,a.start),d=Math.min(u.count,a.start+a.count);for(let m=f,x=d;m<x;m++)lh.fromBufferAttribute(u,m),Up(lh,m,c,s,e,t,this)}}updateMorphTargets(){let t=this.geometry.morphAttributes,n=Object.keys(t);if(n.length>0){let s=t[n[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,a=s.length;r<a;r++){let o=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[o]=r}}}}};function Up(i,e,t,n,s,r,a){let o=Bf.distanceSqToPoint(i);if(o<t){let c=new U;Bf.closestPointToPoint(i,c),c.applyMatrix4(n);let l=s.ray.origin.distanceTo(c);if(l<s.near||l>s.far)return;r.push({distance:l,distanceToRay:Math.sqrt(o),point:c,index:e,face:null,faceIndex:null,barycoord:null,object:a})}}var Oc=class extends Xn{constructor(e=[],t=Ra,n,s,r,a,o,c,l,h){super(e,t,n,s,r,a,o,c,l,h),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(e){this.image=e}},Ts=class extends Xn{constructor(e,t,n,s,r,a,o,c,l){super(e,t,n,s,r,a,o,c,l),this.isCanvasTexture=!0,this.needsUpdate=!0}};var Pi=class extends Xn{constructor(e,t,n=Ei,s,r,a,o=nn,c=nn,l,h=sr,u=1){if(h!==sr&&h!==dr)throw new Error("THREE.DepthTexture: format must be either THREE.DepthFormat or THREE.DepthStencilFormat");let f={width:e,height:t,depth:u};super(f,s,r,a,o,c,h,n,l),this.isDepthTexture=!0,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(e){return super.copy(e),this.source=new Io(Object.assign({},e.image)),this.compareFunction=e.compareFunction,this}toJSON(e){let t=super.toJSON(e);return t.compareFunction=this.compareFunction,t}},Bc=class extends Pi{constructor(e,t=Ei,n=Ra,s,r,a=nn,o=nn,c,l=sr){let h={width:e,height:e,depth:1},u=[h,h,h,h,h,h];super(e,e,t,n,s,r,a,o,c,l),this.image=u,this.isCubeDepthTexture=!0,this.isCubeTexture=!0}get images(){return this.image}set images(e){this.image=e}},kc=class extends Xn{constructor(e=null){super(),this.sourceTexture=e,this.isExternalTexture=!0}copy(e){return super.copy(e),this.sourceTexture=e.sourceTexture,this}},Qi=class i extends Jt{constructor(e=1,t=1,n=1,s=1,r=1,a=1){super(),this.type="BoxGeometry",this.parameters={width:e,height:t,depth:n,widthSegments:s,heightSegments:r,depthSegments:a};let o=this;s=Math.floor(s),r=Math.floor(r),a=Math.floor(a);let c=[],l=[],h=[],u=[],f=0,d=0;m("z","y","x",-1,-1,n,t,e,a,r,0),m("z","y","x",1,-1,n,t,-e,a,r,1),m("x","z","y",1,1,e,n,t,s,a,2),m("x","z","y",1,-1,e,n,-t,s,a,3),m("x","y","z",1,-1,e,t,n,s,r,4),m("x","y","z",-1,-1,e,t,-n,s,r,5),this.setIndex(c),this.setAttribute("position",new Ot(l,3)),this.setAttribute("normal",new Ot(h,3)),this.setAttribute("uv",new Ot(u,2));function m(x,g,p,b,y,_,S,T,v,w,F){let P=_/v,O=S/w,k=_/2,Y=S/2,L=T/2,H=v+1,Q=w+1,Z=0,ye=0,q=new U;for(let ae=0;ae<Q;ae++){let be=ae*O-Y;for(let He=0;He<H;He++){let et=He*P-k;q[x]=et*b,q[g]=be*y,q[p]=L,l.push(q.x,q.y,q.z),q[x]=0,q[g]=0,q[p]=T>0?1:-1,h.push(q.x,q.y,q.z),u.push(He/v),u.push(1-ae/w),Z+=1}}for(let ae=0;ae<w;ae++)for(let be=0;be<v;be++){let He=f+be+H*ae,et=f+be+H*(ae+1),te=f+(be+1)+H*(ae+1),Ae=f+(be+1)+H*ae;c.push(He,et,Ae),c.push(et,te,Ae),ye+=6}o.addGroup(d,ye,F),d+=ye,f+=Z}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new i(e.width,e.height,e.depth,e.widthSegments,e.heightSegments,e.depthSegments)}};var Sa=class i extends Jt{constructor(e=1,t=1,n=1,s=32,r=1,a=!1,o=0,c=Math.PI*2){super(),this.type="CylinderGeometry",this.parameters={radiusTop:e,radiusBottom:t,height:n,radialSegments:s,heightSegments:r,openEnded:a,thetaStart:o,thetaLength:c};let l=this;s=Math.floor(s),r=Math.floor(r);let h=[],u=[],f=[],d=[],m=0,x=[],g=n/2,p=0;b(),a===!1&&(e>0&&y(!0),t>0&&y(!1)),this.setIndex(h),this.setAttribute("position",new Ot(u,3)),this.setAttribute("normal",new Ot(f,3)),this.setAttribute("uv",new Ot(d,2));function b(){let _=new U,S=new U,T=0,v=(t-e)/n;for(let w=0;w<=r;w++){let F=[],P=w/r,O=P*(t-e)+e;for(let k=0;k<=s;k++){let Y=k/s,L=Y*c+o,H=Math.sin(L),Q=Math.cos(L);S.x=O*H,S.y=-P*n+g,S.z=O*Q,u.push(S.x,S.y,S.z),_.set(H,v,Q).normalize(),f.push(_.x,_.y,_.z),d.push(Y,1-P),F.push(m++)}x.push(F)}for(let w=0;w<s;w++)for(let F=0;F<r;F++){let P=x[F][w],O=x[F+1][w],k=x[F+1][w+1],Y=x[F][w+1];(e>0||F!==0)&&(h.push(P,O,Y),T+=3),(t>0||F!==r-1)&&(h.push(O,k,Y),T+=3)}l.addGroup(p,T,0),p+=T}function y(_){let S=m,T=new ut,v=new U,w=0,F=_===!0?e:t,P=_===!0?1:-1;for(let k=1;k<=s;k++)u.push(0,g*P,0),f.push(0,P,0),d.push(.5,.5),m++;let O=m;for(let k=0;k<=s;k++){let L=k/s*c+o,H=Math.cos(L),Q=Math.sin(L);v.x=F*Q,v.y=g*P,v.z=F*H,u.push(v.x,v.y,v.z),f.push(0,P,0),T.x=H*.5+.5,T.y=Q*.5*P+.5,d.push(T.x,T.y),m++}for(let k=0;k<s;k++){let Y=S+k,L=O+k;_===!0?h.push(L,L+1,Y):h.push(L+1,L,Y),w+=3}l.addGroup(p,w,_===!0?1:2),p+=w}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new i(e.radiusTop,e.radiusBottom,e.height,e.radialSegments,e.heightSegments,e.openEnded,e.thetaStart,e.thetaLength)}};var Th=class{constructor(){this.type="Curve",this.arcLengthDivisions=200,this.needsUpdate=!1,this.cacheArcLengths=null}getPoint(){dt("Curve: .getPoint() not implemented.")}getPointAt(e,t){let n=this.getUtoTmapping(e);return this.getPoint(n,t)}getPoints(e=5){let t=[];for(let n=0;n<=e;n++)t.push(this.getPoint(n/e));return t}getSpacedPoints(e=5){let t=[];for(let n=0;n<=e;n++)t.push(this.getPointAt(n/e));return t}getLength(){let e=this.getLengths();return e[e.length-1]}getLengths(e=this.arcLengthDivisions){if(this.cacheArcLengths&&this.cacheArcLengths.length===e+1&&!this.needsUpdate)return this.cacheArcLengths;this.needsUpdate=!1;let t=[],n,s=this.getPoint(0),r=0;t.push(0);for(let a=1;a<=e;a++)n=this.getPoint(a/e),r+=n.distanceTo(s),t.push(r),s=n;return this.cacheArcLengths=t,t}updateArcLengths(){this.needsUpdate=!0,this.getLengths()}getUtoTmapping(e,t=null){let n=this.getLengths(),s=0,r=n.length,a;t?a=t:a=e*n[r-1];let o=0,c=r-1,l;for(;o<=c;)if(s=Math.floor(o+(c-o)/2),l=n[s]-a,l<0)o=s+1;else if(l>0)c=s-1;else{c=s;break}if(s=c,n[s]===a)return s/(r-1);let h=n[s],f=n[s+1]-h,d=(a-h)/f;return(s+d)/(r-1)}getTangent(e,t){let s=e-1e-4,r=e+1e-4;s<0&&(s=0),r>1&&(r=1);let a=this.getPoint(s),o=this.getPoint(r),c=t||(a.isVector2?new ut:new U);return c.copy(o).sub(a).normalize(),c}getTangentAt(e,t){let n=this.getUtoTmapping(e);return this.getTangent(n,t)}computeFrenetFrames(e,t=!1){let n=new U,s=[],r=[],a=[],o=new U,c=new $e;for(let d=0;d<=e;d++){let m=d/e;s[d]=this.getTangentAt(m,new U)}r[0]=new U,a[0]=new U;let l=Number.MAX_VALUE,h=Math.abs(s[0].x),u=Math.abs(s[0].y),f=Math.abs(s[0].z);h<=l&&(l=h,n.set(1,0,0)),u<=l&&(l=u,n.set(0,1,0)),f<=l&&n.set(0,0,1),o.crossVectors(s[0],n).normalize(),r[0].crossVectors(s[0],o),a[0].crossVectors(s[0],r[0]);for(let d=1;d<=e;d++){if(r[d]=r[d-1].clone(),a[d]=a[d-1].clone(),o.crossVectors(s[d-1],s[d]),o.length()>Number.EPSILON){o.normalize();let m=Math.acos(Dt(s[d-1].dot(s[d]),-1,1));r[d].applyMatrix4(c.makeRotationAxis(o,m))}a[d].crossVectors(s[d],r[d])}if(t===!0){let d=Math.acos(Dt(r[0].dot(r[e]),-1,1));d/=e,s[0].dot(o.crossVectors(r[0],r[e]))>0&&(d=-d);for(let m=1;m<=e;m++)r[m].applyMatrix4(c.makeRotationAxis(s[m],d*m)),a[m].crossVectors(s[m],r[m])}return{tangents:s,normals:r,binormals:a}}clone(){return new this.constructor().copy(this)}copy(e){return this.arcLengthDivisions=e.arcLengthDivisions,this.cacheArcLengths=null,this}toJSON(){let e={metadata:{version:4.7,type:"Curve",generator:"Curve.toJSON"}};return e.arcLengthDivisions=this.arcLengthDivisions,e.type=this.type,e}fromJSON(e){return this.arcLengthDivisions=e.arcLengthDivisions,this.cacheArcLengths=null,this}};function _d(){let i=0,e=0,t=0,n=0;function s(r,a,o,c){i=r,e=o,t=-3*r+3*a-2*o-c,n=2*r-2*a+o+c}return{initCatmullRom:function(r,a,o,c,l){s(a,o,l*(o-r),l*(c-a))},initNonuniformCatmullRom:function(r,a,o,c,l,h,u){let f=(a-r)/l-(o-r)/(l+h)+(o-a)/h,d=(o-a)/h-(c-a)/(h+u)+(c-o)/u;f*=h,d*=h,s(a,o,f,d)},calc:function(r){let a=r*r,o=a*r;return i+e*r+t*a+n*o}}}var Op=new U,Bp=new U,Rf=new _d,Cf=new _d,Pf=new _d,Oo=class extends Th{constructor(e=[],t=!1,n="centripetal",s=.5){super(),this.isCatmullRomCurve3=!0,this.type="CatmullRomCurve3",this.points=e,this.closed=t,this.curveType=n,this.tension=s}getPoint(e,t=new U){let n=t,s=this.points,r=s.length,a=(r-(this.closed?0:1))*e,o=Math.floor(a),c=a-o;this.closed?o+=o>0?0:(Math.floor(Math.abs(o)/r)+1)*r:c===0&&o===r-1&&(o=r-2,c=1);let l,h;this.closed||o>0?l=s[(o-1)%r]:(Bp.subVectors(s[0],s[1]).add(s[0]),l=Bp);let u=s[o%r],f=s[(o+1)%r];if(this.closed||o+2<r?h=s[(o+2)%r]:(Op.subVectors(s[r-1],s[r-2]).add(s[r-1]),h=Op),this.curveType==="centripetal"||this.curveType==="chordal"){let d=this.curveType==="chordal"?.5:.25,m=Math.pow(l.distanceToSquared(u),d),x=Math.pow(u.distanceToSquared(f),d),g=Math.pow(f.distanceToSquared(h),d);x<1e-4&&(x=1),m<1e-4&&(m=x),g<1e-4&&(g=x),Rf.initNonuniformCatmullRom(l.x,u.x,f.x,h.x,m,x,g),Cf.initNonuniformCatmullRom(l.y,u.y,f.y,h.y,m,x,g),Pf.initNonuniformCatmullRom(l.z,u.z,f.z,h.z,m,x,g)}else this.curveType==="catmullrom"&&(Rf.initCatmullRom(l.x,u.x,f.x,h.x,this.tension),Cf.initCatmullRom(l.y,u.y,f.y,h.y,this.tension),Pf.initCatmullRom(l.z,u.z,f.z,h.z,this.tension));return n.set(Rf.calc(c),Cf.calc(c),Pf.calc(c)),n}copy(e){super.copy(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){let s=e.points[t];this.points.push(s.clone())}return this.closed=e.closed,this.curveType=e.curveType,this.tension=e.tension,this}toJSON(){let e=super.toJSON();e.points=[];for(let t=0,n=this.points.length;t<n;t++){let s=this.points[t];e.points.push(s.toArray())}return e.closed=this.closed,e.curveType=this.curveType,e.tension=this.tension,e}fromJSON(e){super.fromJSON(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){let s=e.points[t];this.points.push(new U().fromArray(s))}return this.closed=e.closed,this.curveType=e.curveType,this.tension=e.tension,this}};var As=class i extends Jt{constructor(e=1,t=1,n=1,s=1){super(),this.type="PlaneGeometry",this.parameters={width:e,height:t,widthSegments:n,heightSegments:s};let r=e/2,a=t/2,o=Math.floor(n),c=Math.floor(s),l=o+1,h=c+1,u=e/o,f=t/c,d=[],m=[],x=[],g=[];for(let p=0;p<h;p++){let b=p*f-a;for(let y=0;y<l;y++){let _=y*u-r;m.push(_,-b,0),x.push(0,0,1),g.push(y/o),g.push(1-p/c)}}for(let p=0;p<c;p++)for(let b=0;b<o;b++){let y=b+l*p,_=b+l*(p+1),S=b+1+l*(p+1),T=b+1+l*p;d.push(y,_,T),d.push(_,S,T)}this.setIndex(d),this.setAttribute("position",new Ot(m,3)),this.setAttribute("normal",new Ot(x,3)),this.setAttribute("uv",new Ot(g,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new i(e.width,e.height,e.widthSegments,e.heightSegments)}};var Rs=class i extends Jt{constructor(e=1,t=32,n=16,s=0,r=Math.PI*2,a=0,o=Math.PI){super(),this.type="SphereGeometry",this.parameters={radius:e,widthSegments:t,heightSegments:n,phiStart:s,phiLength:r,thetaStart:a,thetaLength:o},t=Math.max(3,Math.floor(t)),n=Math.max(2,Math.floor(n));let c=Math.min(a+o,Math.PI),l=0,h=[],u=new U,f=new U,d=[],m=[],x=[],g=[];for(let p=0;p<=n;p++){let b=[],y=p/n,_=a+y*o,S=e*Math.cos(_),T=Math.sqrt(e*e-S*S),v=0;p===0&&a===0?v=.5/t:p===n&&c===Math.PI&&(v=-.5/t);for(let w=0;w<=t;w++){let F=w/t,P=s+F*r;u.x=-T*Math.cos(P),u.y=S,u.z=T*Math.sin(P),m.push(u.x,u.y,u.z),f.copy(u).normalize(),x.push(f.x,f.y,f.z),g.push(F+v,1-y),b.push(l++)}h.push(b)}for(let p=0;p<n;p++)for(let b=0;b<t;b++){let y=h[p][b+1],_=h[p][b],S=h[p+1][b],T=h[p+1][b+1];(p!==0||a>0)&&d.push(y,_,T),(p!==n-1||c<Math.PI)&&d.push(_,S,T)}this.setIndex(d),this.setAttribute("position",new Ot(m,3)),this.setAttribute("normal",new Ot(x,3)),this.setAttribute("uv",new Ot(g,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new i(e.radius,e.widthSegments,e.heightSegments,e.phiStart,e.phiLength,e.thetaStart,e.thetaLength)}};var zc=class i extends Jt{constructor(e=1,t=.4,n=12,s=48,r=Math.PI*2,a=0,o=Math.PI*2){super(),this.type="TorusGeometry",this.parameters={radius:e,tube:t,radialSegments:n,tubularSegments:s,arc:r,thetaStart:a,thetaLength:o},n=Math.floor(n),s=Math.floor(s);let c=[],l=[],h=[],u=[],f=new U,d=new U,m=new U;for(let x=0;x<=n;x++){let g=a+x/n*o;for(let p=0;p<=s;p++){let b=p/s*r;d.x=(e+t*Math.cos(g))*Math.cos(b),d.y=(e+t*Math.cos(g))*Math.sin(b),d.z=t*Math.sin(g),l.push(d.x,d.y,d.z),f.x=e*Math.cos(b),f.y=e*Math.sin(b),m.subVectors(d,f).normalize(),h.push(m.x,m.y,m.z),u.push(p/s),u.push(x/n)}}for(let x=1;x<=n;x++)for(let g=1;g<=s;g++){let p=(s+1)*x+g-1,b=(s+1)*(x-1)+g-1,y=(s+1)*(x-1)+g,_=(s+1)*x+g;c.push(p,b,_),c.push(b,y,_)}this.setIndex(c),this.setAttribute("position",new Ot(l,3)),this.setAttribute("normal",new Ot(h,3)),this.setAttribute("uv",new Ot(u,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new i(e.radius,e.tube,e.radialSegments,e.tubularSegments,e.arc,e.thetaStart,e.thetaLength)}};function Ia(i){let e={};for(let t in i){e[t]={};for(let n in i[t]){let s=i[t][n];if(kp(s))s.isRenderTargetTexture?(dt("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),e[t][n]=null):e[t][n]=s.clone();else if(Array.isArray(s))if(kp(s[0])){let r=[];for(let a=0,o=s.length;a<o;a++)r[a]=s[a].clone();e[t][n]=r}else e[t][n]=s.slice();else e[t][n]=s}}return e}function ui(i){let e={};for(let t=0;t<i.length;t++){let n=Ia(i[t]);for(let s in n)e[s]=n[s]}return e}function kp(i){return i&&(i.isColor||i.isMatrix3||i.isMatrix4||i.isVector2||i.isVector3||i.isVector4||i.isTexture||i.isQuaternion)}function e1(i){let e=[];for(let t=0;t<i.length;t++)e.push(i[t].clone());return e}function yd(i){let e=i.getRenderTarget();return e===null?i.outputColorSpace:e.isXRRenderTarget===!0?e.texture.colorSpace:It.workingColorSpace}var Lm={clone:Ia,merge:ui},t1=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,n1=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`,on=class extends Si{constructor(e){super(),this.isShaderMaterial=!0,this.type="ShaderMaterial",this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=t1,this.fragmentShader=n1,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,e!==void 0&&this.setValues(e)}copy(e){return super.copy(e),this.fragmentShader=e.fragmentShader,this.vertexShader=e.vertexShader,this.uniforms=Ia(e.uniforms),this.uniformsGroups=e1(e.uniformsGroups),this.defines=Object.assign({},e.defines),this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.fog=e.fog,this.lights=e.lights,this.clipping=e.clipping,this.extensions=Object.assign({},e.extensions),this.glslVersion=e.glslVersion,this.defaultAttributeValues=Object.assign({},e.defaultAttributeValues),this.index0AttributeName=e.index0AttributeName,this.uniformsNeedUpdate=e.uniformsNeedUpdate,this}toJSON(e){let t=super.toJSON(e);t.glslVersion=this.glslVersion,t.uniforms={};for(let s in this.uniforms){let a=this.uniforms[s].value;a&&a.isTexture?t.uniforms[s]={type:"t",value:a.toJSON(e).uuid}:a&&a.isColor?t.uniforms[s]={type:"c",value:a.getHex()}:a&&a.isVector2?t.uniforms[s]={type:"v2",value:a.toArray()}:a&&a.isVector3?t.uniforms[s]={type:"v3",value:a.toArray()}:a&&a.isVector4?t.uniforms[s]={type:"v4",value:a.toArray()}:a&&a.isMatrix3?t.uniforms[s]={type:"m3",value:a.toArray()}:a&&a.isMatrix4?t.uniforms[s]={type:"m4",value:a.toArray()}:t.uniforms[s]={value:a}}Object.keys(this.defines).length>0&&(t.defines=this.defines),t.vertexShader=this.vertexShader,t.fragmentShader=this.fragmentShader,t.lights=this.lights,t.clipping=this.clipping;let n={};for(let s in this.extensions)this.extensions[s]===!0&&(n[s]=!0);return Object.keys(n).length>0&&(t.extensions=n),t}fromJSON(e,t){if(super.fromJSON(e,t),e.uniforms!==void 0)for(let n in e.uniforms){let s=e.uniforms[n];switch(this.uniforms[n]={},s.type){case"t":this.uniforms[n].value=t[s.value]||null;break;case"c":this.uniforms[n].value=new at().setHex(s.value);break;case"v2":this.uniforms[n].value=new ut().fromArray(s.value);break;case"v3":this.uniforms[n].value=new U().fromArray(s.value);break;case"v4":this.uniforms[n].value=new Pt().fromArray(s.value);break;case"m3":this.uniforms[n].value=new Mt().fromArray(s.value);break;case"m4":this.uniforms[n].value=new $e().fromArray(s.value);break;default:this.uniforms[n].value=s.value}}if(e.defines!==void 0&&(this.defines=e.defines),e.vertexShader!==void 0&&(this.vertexShader=e.vertexShader),e.fragmentShader!==void 0&&(this.fragmentShader=e.fragmentShader),e.glslVersion!==void 0&&(this.glslVersion=e.glslVersion),e.extensions!==void 0)for(let n in e.extensions)this.extensions[n]=e.extensions[n];return e.lights!==void 0&&(this.lights=e.lights),e.clipping!==void 0&&(this.clipping=e.clipping),this}},Ah=class extends on{constructor(e){super(e),this.isRawShaderMaterial=!0,this.type="RawShaderMaterial"}},ei=class extends Si{constructor(e){super(),this.isMeshStandardMaterial=!0,this.type="MeshStandardMaterial",this.defines={STANDARD:""},this.color=new at(16777215),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new at(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=Mu,this.normalScale=new ut(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new Vi,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.defines={STANDARD:""},this.color.copy(e.color),this.roughness=e.roughness,this.metalness=e.metalness,this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.emissive.copy(e.emissive),this.emissiveMap=e.emissiveMap,this.emissiveIntensity=e.emissiveIntensity,this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.roughnessMap=e.roughnessMap,this.metalnessMap=e.metalnessMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.envMapIntensity=e.envMapIntensity,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.flatShading=e.flatShading,this.fog=e.fog,this}},jn=class extends ei{constructor(e){super(),this.isMeshPhysicalMaterial=!0,this.defines={STANDARD:"",PHYSICAL:""},this.type="MeshPhysicalMaterial",this.anisotropyRotation=0,this.anisotropyMap=null,this.clearcoatMap=null,this.clearcoatRoughness=0,this.clearcoatRoughnessMap=null,this.clearcoatNormalScale=new ut(1,1),this.clearcoatNormalMap=null,this.diffuseRoughnessMap=null,this.ior=1.5,Object.defineProperty(this,"reflectivity",{get:function(){return Dt(2.5*(this.ior-1)/(this.ior+1),0,1)},set:function(t){this.ior=(1+.4*t)/(1-.4*t)}}),this.iridescenceMap=null,this.iridescenceIOR=1.3,this.iridescenceThicknessMinimum=100,this.iridescenceThicknessMaximum=400,this.iridescenceThicknessMap=null,this.sheenColor=new at(0),this.sheenColorMap=null,this.sheenRoughness=1,this.sheenRoughnessMap=null,this.transmissionMap=null,this.thickness=0,this.thicknessMap=null,this.attenuationDistance=1/0,this.attenuationColor=new at(1,1,1),this.specularIntensity=1,this.specularIntensityMap=null,this.specularColor=new at(1,1,1),this.specularColorMap=null,this._anisotropy=0,this._clearcoat=0,this._diffuseRoughness=0,this._dispersion=0,this._iridescence=0,this._retroreflectivity=0,this._sheen=0,this._transmission=0,this.setValues(e)}get anisotropy(){return this._anisotropy}set anisotropy(e){this._anisotropy>0!=e>0&&this.version++,this._anisotropy=e}get clearcoat(){return this._clearcoat}set clearcoat(e){this._clearcoat>0!=e>0&&this.version++,this._clearcoat=e}get diffuseRoughness(){return this._diffuseRoughness}set diffuseRoughness(e){this._diffuseRoughness>0!=e>0&&this.version++,this._diffuseRoughness=e}get iridescence(){return this._iridescence}set iridescence(e){this._iridescence>0!=e>0&&this.version++,this._iridescence=e}get dispersion(){return this._dispersion}set dispersion(e){this._dispersion>0!=e>0&&this.version++,this._dispersion=e}get retroreflectivity(){return this._retroreflectivity}set retroreflectivity(e){this._retroreflectivity>0!=e>0&&this.version++,this._retroreflectivity=e}get sheen(){return this._sheen}set sheen(e){this._sheen>0!=e>0&&this.version++,this._sheen=e}get transmission(){return this._transmission}set transmission(e){this._transmission>0!=e>0&&this.version++,this._transmission=e}get iridescenceThicknessRange(){return pa('MeshPhysicalMaterial: The "iridescenceThicknessRange" property has been replaced by "iridescenceThicknessMinimum" and "iridescenceThicknessMaximum".'),[this.iridescenceThicknessMinimum,this.iridescenceThicknessMaximum]}set iridescenceThicknessRange(e){pa('MeshPhysicalMaterial: The "iridescenceThicknessRange" property has been replaced by "iridescenceThicknessMinimum" and "iridescenceThicknessMaximum".'),this.iridescenceThicknessMinimum=e[0],this.iridescenceThicknessMaximum=e[1]}copy(e){return super.copy(e),this.defines={STANDARD:"",PHYSICAL:""},this.anisotropy=e.anisotropy,this.anisotropyRotation=e.anisotropyRotation,this.anisotropyMap=e.anisotropyMap,this.clearcoat=e.clearcoat,this.clearcoatMap=e.clearcoatMap,this.clearcoatRoughness=e.clearcoatRoughness,this.clearcoatRoughnessMap=e.clearcoatRoughnessMap,this.clearcoatNormalMap=e.clearcoatNormalMap,this.clearcoatNormalScale.copy(e.clearcoatNormalScale),this.diffuseRoughness=e.diffuseRoughness,this.diffuseRoughnessMap=e.diffuseRoughnessMap,this.dispersion=e.dispersion,this.ior=e.ior,this.iridescence=e.iridescence,this.iridescenceMap=e.iridescenceMap,this.iridescenceIOR=e.iridescenceIOR,this.iridescenceThicknessMinimum=e.iridescenceThicknessMinimum,this.iridescenceThicknessMaximum=e.iridescenceThicknessMaximum,this.iridescenceThicknessMap=e.iridescenceThicknessMap,this.retroreflectivity=e.retroreflectivity,this.sheen=e.sheen,this.sheenColor.copy(e.sheenColor),this.sheenColorMap=e.sheenColorMap,this.sheenRoughness=e.sheenRoughness,this.sheenRoughnessMap=e.sheenRoughnessMap,this.transmission=e.transmission,this.transmissionMap=e.transmissionMap,this.thickness=e.thickness,this.thicknessMap=e.thicknessMap,this.attenuationDistance=e.attenuationDistance,this.attenuationColor.copy(e.attenuationColor),this.specularIntensity=e.specularIntensity,this.specularIntensityMap=e.specularIntensityMap,this.specularColor.copy(e.specularColor),this.specularColorMap=e.specularColorMap,this}};var or=class extends Si{constructor(e){super(),this.isMeshDepthMaterial=!0,this.type="MeshDepthMaterial",this.depthPacking=vm,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(e)}copy(e){return super.copy(e),this.depthPacking=e.depthPacking,this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this}},Rh=class extends Si{constructor(e){super(),this.isMeshDistanceMaterial=!0,this.type="MeshDistanceMaterial",this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(e)}copy(e){return super.copy(e),this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this}};function Or(i,e){return!i||i.constructor===e?i:typeof e.BYTES_PER_ELEMENT=="number"?new e(i):Array.prototype.slice.call(i)}function Tc(i){return i!==void 0&&i.inTangents!==void 0&&i.outTangents!==void 0}function i1(i){function e(s,r){return i[s]-i[r]}let t=i.length,n=new Array(t);for(let s=0;s!==t;++s)n[s]=s;return n.sort(e),n}function zp(i,e,t){let n=i.length,s=new i.constructor(n);for(let r=0,a=0;a!==n;++r){let o=t[r]*e;for(let c=0;c!==e;++c)s[a++]=i[o+c]}return s}function s1(i,e,t,n){let s=1,r=i[0];for(;r!==void 0&&r[n]===void 0;)r=i[s++];if(r===void 0)return;let a=r[n];if(a!==void 0)if(Array.isArray(a))do a=r[n],a!==void 0&&(e.push(r.time),t.push(...a)),r=i[s++];while(r!==void 0);else if(a.toArray!==void 0)do a=r[n],a!==void 0&&(e.push(r.time),a.toArray(t,t.length)),r=i[s++];while(r!==void 0);else do a=r[n],a!==void 0&&(e.push(r.time),t.push(a)),r=i[s++];while(r!==void 0)}var Cs=class{constructor(e,t,n,s){this.parameterPositions=e,this._cachedIndex=0,this.resultBuffer=s!==void 0?s:new t.constructor(n),this.sampleValues=t,this.valueSize=n,this.settings=null,this.DefaultSettings_={}}evaluate(e){let t=this.parameterPositions,n=this._cachedIndex,s=t[n],r=t[n-1];n:{e:{let a;t:{i:if(!(e<s)){for(let o=n+2;;){if(s===void 0){if(e<r)break i;return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}if(n===o)break;if(r=s,s=t[++n],e<s)break e}a=t.length;break t}if(!(e>=r)){let o=t[1];e<o&&(n=2,r=o);for(let c=n-2;;){if(r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(n===c)break;if(s=r,r=t[--n-1],e>=r)break e}a=n,n=0;break t}break n}for(;n<a;){let o=n+a>>>1;e<t[o]?a=o:n=o+1}if(s=t[n],r=t[n-1],r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(s===void 0)return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}this._cachedIndex=n,this.intervalChanged_(n,r,s)}return this.interpolate_(n,r,e,s)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(e){let t=this.resultBuffer,n=this.sampleValues,s=this.valueSize,r=e*s;for(let a=0;a!==s;++a)t[a]=n[r+a];return t}interpolate_(){throw new Error("THREE.Interpolant: Call to abstract method.")}intervalChanged_(){}},Ch=class extends Cs{constructor(e,t,n,s){super(e,t,n,s),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:Nf,endingEnd:Nf}}intervalChanged_(e,t,n){let s=this.parameterPositions,r=e-2,a=e+1,o=s[r],c=s[a];if(o===void 0)switch(this.getSettings_().endingStart){case Uf:r=e,o=2*t-n;break;case Of:r=s.length-2,o=t+s[r]-s[r+1];break;default:r=e,o=n}if(c===void 0)switch(this.getSettings_().endingEnd){case Uf:a=e,c=2*n-t;break;case Of:a=1,c=n+s[1]-s[0];break;default:a=e-1,c=t}let l=(n-t)*.5,h=this.valueSize;this._weightPrev=l/(t-o),this._weightNext=l/(c-n),this._offsetPrev=r*h,this._offsetNext=a*h}interpolate_(e,t,n,s){let r=this.resultBuffer,a=this.sampleValues,o=this.valueSize,c=e*o,l=c-o,h=this._offsetPrev,u=this._offsetNext,f=this._weightPrev,d=this._weightNext,m=(n-t)/(s-t),x=m*m,g=x*m,p=-f*g+2*f*x-f*m,b=(1+f)*g+(-1.5-2*f)*x+(-.5+f)*m+1,y=(-1-d)*g+(1.5+d)*x+.5*m,_=d*g-d*x;for(let S=0;S!==o;++S)r[S]=p*a[h+S]+b*a[l+S]+y*a[c+S]+_*a[u+S];return r}},Ph=class extends Cs{constructor(e,t,n,s){super(e,t,n,s)}interpolate_(e,t,n,s){let r=this.resultBuffer,a=this.sampleValues,o=this.valueSize,c=e*o,l=c-o,h=(n-t)/(s-t),u=1-h;for(let f=0;f!==o;++f)r[f]=a[l+f]*u+a[c+f]*h;return r}},Ih=class extends Cs{constructor(e,t,n,s){super(e,t,n,s)}interpolate_(e){return this.copySampleValue_(e-1)}},Dh=class extends Cs{interpolate_(e,t,n,s){let r=this.resultBuffer,a=this.sampleValues,o=this.valueSize,c=e*o,l=c-o,h=this.inTangents,u=this.outTangents;if(!h||!u){let m=(n-t)/(s-t),x=1-m;for(let g=0;g!==o;++g)r[g]=a[l+g]*x+a[c+g]*m;return r}let f=o*2,d=e-1;for(let m=0;m!==o;++m){let x=a[l+m],g=a[c+m],p=d*f+m*2,b=u[p],y=u[p+1],_=e*f+m*2,S=h[_],T=h[_+1],v=a1(n,t,b,S,s);r[m]=Fm(v,x,y,T,g)}return r}};function Fm(i,e,t,n,s){let r=1-i;return r*r*r*e+3*r*r*i*t+3*r*i*i*n+i*i*i*s}function r1(i,e,t,n,s){let r=1-i;return 3*r*r*(t-e)+6*r*i*(n-t)+3*i*i*(s-n)}function a1(i,e,t,n,s){let r=(i-e)/(s-e);for(let a=0;a<8;a++){let o=Fm(r,e,t,n,s)-i;if(Math.abs(o)<1e-10)break;let c=r1(r,e,t,n,s);if(Math.abs(c)<1e-10)break;r=Math.max(0,Math.min(1,r-o/c))}return r}var Ii=class{constructor(e,t,n,s){if(e===void 0)throw new Error("THREE.KeyframeTrack: track name is undefined");if(t===void 0||t.length===0)throw new Error("THREE.KeyframeTrack: no keyframes in track named "+e);this.name=e,this.times=Or(t,this.TimeBufferType),this.values=Or(n,this.ValueBufferType),this.setInterpolation(s||this.DefaultInterpolation)}static toJSON(e){let t=e.constructor,n;if(t.toJSON!==this.toJSON)n=t.toJSON(e);else{n={name:e.name,times:Or(e.times,Array),values:Or(e.values,Array)};let s=e.getInterpolation();s!==e.DefaultInterpolation&&(n.interpolation=s),Tc(e.settings)&&(n.settings={inTangents:Or(e.settings.inTangents,Array),outTangents:Or(e.settings.outTangents,Array)})}return n.type=e.ValueTypeName,n}InterpolantFactoryMethodDiscrete(e){return new Ih(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodLinear(e){return new Ph(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodSmooth(e){return new Ch(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodBezier(e){let t=new Dh(this.times,this.values,this.getValueSize(),e);return this.settings&&(t.inTangents=this.settings.inTangents,t.outTangents=this.settings.outTangents),t}setInterpolation(e){let t;switch(e){case ma:t=this.InterpolantFactoryMethodDiscrete;break;case ga:t=this.InterpolantFactoryMethodLinear;break;case fh:t=this.InterpolantFactoryMethodSmooth;break;case Ff:t=this.InterpolantFactoryMethodBezier;break}if(t===void 0){let n="unsupported interpolation for "+this.ValueTypeName+" keyframe track named "+this.name;if(this.createInterpolant===void 0)if(e!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw new Error(n);return dt("KeyframeTrack:",n),this}return this.createInterpolant=t,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return ma;case this.InterpolantFactoryMethodLinear:return ga;case this.InterpolantFactoryMethodSmooth:return fh;case this.InterpolantFactoryMethodBezier:return Ff}}getValueSize(){return this.values.length/this.times.length}shift(e){if(e!==0){let t=this.times;for(let n=0,s=t.length;n!==s;++n)t[n]+=e;Tc(this.settings)&&(Hp(this.settings.inTangents,e),Hp(this.settings.outTangents,e))}return this}scale(e){if(e!==1){let t=this.times;for(let n=0,s=t.length;n!==s;++n)t[n]*=e;Tc(this.settings)&&(Gp(this.settings.inTangents,e),Gp(this.settings.outTangents,e))}return this}trim(e,t){let n=this.times,s=n.length,r=0,a=s-1;for(;r!==s&&n[r]<e;)++r;for(;a!==-1&&n[a]>t;)--a;if(++a,r!==0||a!==s){r>=a&&(a=Math.max(a,1),r=a-1);let o=this.getValueSize();this.times=n.slice(r,a),this.values=this.values.slice(r*o,a*o)}return this}validate(){let e=!0,t=this.getValueSize();t-Math.floor(t)!==0&&(wt("KeyframeTrack: Invalid value size in track.",this),e=!1);let n=this.times,s=this.values,r=n.length;r===0&&(wt("KeyframeTrack: Track is empty.",this),e=!1);let a=null;for(let o=0;o!==r;o++){let c=n[o];if(typeof c=="number"&&isNaN(c)){wt("KeyframeTrack: Time is not a valid number.",this,o,c),e=!1;break}if(a!==null&&a>c){wt("KeyframeTrack: Out of order keys.",this,o,c,a),e=!1;break}a=c}if(s!==void 0&&bb(s))for(let o=0,c=s.length;o!==c;++o){let l=s[o];if(isNaN(l)){wt("KeyframeTrack: Value is not a valid number.",this,o,l),e=!1;break}}return e}optimize(){let e=this.times.slice(),t=this.values.slice(),n=this.getValueSize(),s=this.getInterpolation()===fh,r=e.length-1,a=1;for(let o=1;o<r;++o){let c=!1,l=e[o],h=e[o+1];if(l!==h&&(o!==1||l!==e[0]))if(s)c=!0;else{let u=o*n,f=u-n,d=u+n;for(let m=0;m!==n;++m){let x=t[u+m];if(x!==t[f+m]||x!==t[d+m]){c=!0;break}}}if(c){if(o!==a){e[a]=e[o];let u=o*n,f=a*n;for(let d=0;d!==n;++d)t[f+d]=t[u+d]}++a}}if(r>0){e[a]=e[r];for(let o=r*n,c=a*n,l=0;l!==n;++l)t[c+l]=t[o+l];++a}return a!==e.length?(this.times=e.slice(0,a),this.values=t.slice(0,a*n)):(this.times=e,this.values=t),this}clone(){let e=this.times.slice(),t=this.values.slice(),n=this.constructor,s=new n(this.name,e,t);return s.createInterpolant=this.createInterpolant,Tc(this.settings)&&(s.settings={inTangents:this.settings.inTangents.slice(),outTangents:this.settings.outTangents.slice()}),s}};function Hp(i,e){for(let t=0,n=i.length;t!==n;t+=2)i[t]+=e}function Gp(i,e){for(let t=0,n=i.length;t!==n;t+=2)i[t]*=e}Ii.prototype.ValueTypeName="";Ii.prototype.TimeBufferType=Float32Array;Ii.prototype.ValueBufferType=Float32Array;Ii.prototype.DefaultInterpolation=ga;var cr=class extends Ii{constructor(e,t,n){super(e,t,n)}};cr.prototype.ValueTypeName="bool";cr.prototype.ValueBufferType=Array;cr.prototype.DefaultInterpolation=ma;cr.prototype.InterpolantFactoryMethodLinear=void 0;cr.prototype.InterpolantFactoryMethodSmooth=void 0;var Hc=class extends Ii{constructor(e,t,n,s){super(e,t,n,s)}};Hc.prototype.ValueTypeName="color";var lr=class extends Ii{constructor(e,t,n,s){super(e,t,n,s)}};lr.prototype.ValueTypeName="number";var Lh=class extends Cs{constructor(e,t,n,s){super(e,t,n,s)}interpolate_(e,t,n,s){let r=this.resultBuffer,a=this.sampleValues,o=this.valueSize,c=(n-t)/(s-t),l=e*o;for(let h=l+o;l!==h;l+=4)sn.slerpFlat(r,0,a,l-o,a,l,c);return r}},hr=class extends Ii{constructor(e,t,n,s){super(e,t,n,s)}InterpolantFactoryMethodLinear(e){return new Lh(this.times,this.values,this.getValueSize(),e)}};hr.prototype.ValueTypeName="quaternion";hr.prototype.InterpolantFactoryMethodSmooth=void 0;var ur=class extends Ii{constructor(e,t,n){super(e,t,n)}};ur.prototype.ValueTypeName="string";ur.prototype.ValueBufferType=Array;ur.prototype.DefaultInterpolation=ma;ur.prototype.InterpolantFactoryMethodLinear=void 0;ur.prototype.InterpolantFactoryMethodSmooth=void 0;var zr=class extends Ii{constructor(e,t,n,s){super(e,t,n,s)}};zr.prototype.ValueTypeName="vector";var Gc=class{constructor(e="",t=-1,n=[],s=xm){this.name=e,this.tracks=n,this.duration=t,this.blendMode=s,this.uuid=Ds(),this.userData={},this.duration<0&&this.resetDuration()}static parse(e){let t=[],n=e.tracks,s=1/(e.fps||1);for(let a=0,o=n.length;a!==o;++a)t.push(c1(n[a]).scale(s));let r=new this(e.name,e.duration,t,e.blendMode);return r.uuid=e.uuid,r.userData=JSON.parse(e.userData||"{}"),r}static toJSON(e){let t=[],n=e.tracks,s={name:e.name,duration:e.duration,tracks:t,uuid:e.uuid,blendMode:e.blendMode,userData:JSON.stringify(e.userData)};for(let r=0,a=n.length;r!==a;++r)t.push(Ii.toJSON(n[r]));return s}static CreateFromMorphTargetSequence(e,t,n,s){let r=t.length,a=[];for(let o=0;o<r;o++){let c=[],l=[];c.push((o+r-1)%r,o,(o+1)%r),l.push(0,1,0);let h=i1(c);c=zp(c,1,h),l=zp(l,1,h),!s&&c[0]===0&&(c.push(r),l.push(l[0])),a.push(new lr(".morphTargetInfluences["+t[o].name+"]",c,l).scale(1/n))}return new this(e,-1,a)}static findByName(e,t){let n=e;if(!Array.isArray(e)){let s=e;n=s.geometry&&s.geometry.animations||s.animations}for(let s=0;s<n.length;s++)if(n[s].name===t)return n[s];return null}static CreateClipsFromMorphTargetSequences(e,t,n){let s={},r=/^([\w-]*?)([\d]+)$/;for(let o=0,c=e.length;o<c;o++){let l=e[o],h=l.name.match(r);if(h&&h.length>1){let u=h[1],f=s[u];f||(s[u]=f=[]),f.push(l)}}let a=[];for(let o in s)a.push(this.CreateFromMorphTargetSequence(o,s[o],t,n));return a}resetDuration(){let e=this.tracks,t=0;for(let n=0,s=e.length;n!==s;++n){let r=this.tracks[n];t=Math.max(t,r.times[r.times.length-1])}return this.duration=t,this}trim(){for(let e=0;e<this.tracks.length;e++)this.tracks[e].trim(0,this.duration);return this}validate(){let e=!0;for(let t=0;t<this.tracks.length;t++)e=e&&this.tracks[t].validate();return e}optimize(){for(let e=0;e<this.tracks.length;e++)this.tracks[e].optimize();return this}clone(){let e=[];for(let n=0;n<this.tracks.length;n++)e.push(this.tracks[n].clone());let t=new this.constructor(this.name,this.duration,e,this.blendMode);return t.userData=JSON.parse(JSON.stringify(this.userData)),t}toJSON(){return this.constructor.toJSON(this)}};function o1(i){switch(i.toLowerCase()){case"scalar":case"double":case"float":case"number":case"integer":return lr;case"vector":case"vector2":case"vector3":case"vector4":return zr;case"color":return Hc;case"quaternion":return hr;case"bool":case"boolean":return cr;case"string":return ur}throw new Error("THREE.KeyframeTrack: Unsupported typeName: "+i)}function c1(i){if(i.type===void 0)throw new Error("THREE.KeyframeTrack: track type undefined, can not parse");let e=o1(i.type);if(i.times===void 0){let n=[],s=[];s1(i.keys,n,s,"value"),i.times=n,i.values=s}let t;return e.parse!==void 0?t=e.parse(i):t=new e(i.name,i.times,i.values,i.interpolation),Tc(i.settings)&&(t.settings={inTangents:Or(i.settings.inTangents,Float32Array),outTangents:Or(i.settings.outTangents,Float32Array)}),t}var ws={enabled:!1,files:{},add:function(i,e){this.enabled!==!1&&(Vp(i)||(this.files[i]=e))},get:function(i){if(this.enabled!==!1&&!Vp(i))return this.files[i]},remove:function(i){delete this.files[i]},clear:function(){this.files={}}};function Vp(i){try{let e=i.slice(i.indexOf(":")+1);return new URL(e).protocol==="blob:"}catch{return!1}}var Fh=class{constructor(e,t,n){let s=this,r=!1,a=0,o=0,c,l=[];this.onStart=void 0,this.onLoad=e,this.onProgress=t,this.onError=n,this._abortController=null,this.itemStart=function(h){o++,r===!1&&s.onStart!==void 0&&s.onStart(h,a,o),r=!0},this.itemEnd=function(h){a++,s.onProgress!==void 0&&s.onProgress(h,a,o),a===o&&(r=!1,s.onLoad!==void 0&&s.onLoad())},this.itemError=function(h){s.onError!==void 0&&s.onError(h)},this.resolveURL=function(h){return h=h.normalize("NFC"),c?c(h):h},this.setURLModifier=function(h){return c=h,this},this.addHandler=function(h,u){return l.push(h,u),this},this.removeHandler=function(h){let u=l.indexOf(h);return u!==-1&&l.splice(u,2),this},this.getHandler=function(h){for(let u=0,f=l.length;u<f;u+=2){let d=l[u],m=l[u+1];if(d.global&&(d.lastIndex=0),d.test(h))return m}return null},this.abort=function(){return this.abortController.abort(),this._abortController=null,this}}get abortController(){return this._abortController||(this._abortController=new AbortController),this._abortController}},Nm=new Fh,Ps=class{constructor(e){this.manager=e!==void 0?e:Nm,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={},this.priority="auto",this.cache="default",typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}load(){}loadAsync(e,t){let n=this;return new Promise(function(s,r){n.load(e,s,t,r)})}parse(){}setCrossOrigin(e){return this.crossOrigin=e,this}setWithCredentials(e){return this.withCredentials=e,this}setPath(e){return this.path=e,this}setResourcePath(e){return this.resourcePath=e,this}setRequestHeader(e){return this.requestHeader=e,this}setPriority(e){return this.priority=e,this}setCache(e){return this.cache=e,this}abort(){return this}};Ps.DEFAULT_MATERIAL_NAME="__DEFAULT";var tr={},kf=class extends Error{constructor(e,t){super(e),this.response=t}},Bo=class extends Ps{constructor(e){super(e),this.mimeType="",this.responseType="",this._abortController=new AbortController}load(e,t,n,s){e===void 0&&(e=""),this.path!==void 0&&(e=this.path+e),e=this.manager.resolveURL(e);let r=ws.get(`file:${e}`);if(r!==void 0){this.manager.itemStart(e),setTimeout(()=>{t&&t(r),this.manager.itemEnd(e)},0);return}if(tr[e]!==void 0){tr[e].push({onLoad:t,onProgress:n,onError:s});return}tr[e]=[],tr[e].push({onLoad:t,onProgress:n,onError:s});let a=new Request(e,{headers:new Headers(this.requestHeader),credentials:this.withCredentials?"include":"same-origin",priority:this.priority,cache:this.cache,signal:typeof AbortSignal.any=="function"?AbortSignal.any([this._abortController.signal,this.manager.abortController.signal]):this._abortController.signal}),o=this.mimeType,c=this.responseType;fetch(a).then(l=>{if(l.status===200||l.status===0){if(l.status===0&&dt("FileLoader: HTTP Status 0 received."),typeof ReadableStream>"u"||l.body===void 0||l.body.getReader===void 0)return l;let h=tr[e],u=l.body.getReader(),f=l.headers.get("X-File-Size")||l.headers.get("Content-Length"),d=f?parseInt(f):0,m=d!==0,x=0,g=new ReadableStream({start(p){b();function b(){u.read().then(({done:y,value:_})=>{if(y)p.close();else{x+=_.byteLength;let S=new ProgressEvent("progress",{lengthComputable:m,loaded:x,total:d});for(let T=0,v=h.length;T<v;T++){let w=h[T];w.onProgress&&w.onProgress(S)}p.enqueue(_),b()}},y=>{p.error(y)})}}});return new Response(g)}else throw new kf(`fetch for "${l.url}" responded with ${l.status}: ${l.statusText}`,l)}).then(l=>{switch(c){case"arraybuffer":return l.arrayBuffer();case"blob":return l.blob();case"document":return l.text().then(h=>new DOMParser().parseFromString(h,o));case"json":return l.json();default:if(o==="")return l.text();{let u=/charset="?([^;"\s]*)"?/i.exec(o),f=u&&u[1]?u[1].toLowerCase():void 0,d=new TextDecoder(f);return l.arrayBuffer().then(m=>d.decode(m))}}}).then(l=>{ws.add(`file:${e}`,l);let h=tr[e];delete tr[e];for(let u=0,f=h.length;u<f;u++){let d=h[u];d.onLoad&&d.onLoad(l)}}).catch(l=>{let h=tr[e];if(h===void 0)throw this.manager.itemError(e),l;delete tr[e];for(let u=0,f=h.length;u<f;u++){let d=h[u];d.onError&&d.onError(l)}this.manager.itemError(e)}).finally(()=>{this.manager.itemEnd(e)}),this.manager.itemStart(e)}setResponseType(e){return this.responseType=e,this}setMimeType(e){return this.mimeType=e,this}abort(){return this._abortController.abort(),this._abortController=new AbortController,this}};var Mo=new WeakMap,Nh=class extends Ps{constructor(e){super(e)}load(e,t,n,s){this.path!==void 0&&(e=this.path+e),e=this.manager.resolveURL(e);let r=this,a=ws.get(`image:${e}`);if(a!==void 0){if(a.complete===!0)r.manager.itemStart(e),setTimeout(function(){t&&t(a),r.manager.itemEnd(e)},0);else{let u=Mo.get(a);u===void 0&&(u=[],Mo.set(a,u)),u.push({onLoad:t,onError:s})}return a}let o=Co("img");function c(){h(),t&&t(this);let u=Mo.get(this)||[];for(let f=0;f<u.length;f++){let d=u[f];d.onLoad&&d.onLoad(this)}Mo.delete(this),r.manager.itemEnd(e)}function l(u){h(),s&&s(u),ws.remove(`image:${e}`);let f=Mo.get(this)||[];for(let d=0;d<f.length;d++){let m=f[d];m.onError&&m.onError(u)}Mo.delete(this),r.manager.itemError(e),r.manager.itemEnd(e)}function h(){o.removeEventListener("load",c,!1),o.removeEventListener("error",l,!1)}return o.addEventListener("load",c,!1),o.addEventListener("error",l,!1),e.slice(0,5)!=="data:"&&this.crossOrigin!==void 0&&(o.crossOrigin=this.crossOrigin),ws.add(`image:${e}`,o),r.manager.itemStart(e),o.fetchPriority=this.priority,o.src=e,o}};var wa=class extends Ps{constructor(e){super(e)}load(e,t,n,s){let r=new Xn,a=new Nh(this.manager);return a.setPriority(this.priority),a.setCache(this.cache),a.setCrossOrigin(this.crossOrigin),a.setPath(this.path),a.load(e,function(o){r.image=o,r.needsUpdate=!0,t!==void 0&&t(r)},n,s),r}},ko=class extends gn{static registerNode(e){this.prototype._lightNode=e}constructor(e,t=1){super(),this.isLight=!0,this.type="Light",this.color=new at(e),this.intensity=t}copy(e,t){return super.copy(e,t),this.color.copy(e.color),this.intensity=e.intensity,this}toJSON(e){let t=super.toJSON(e);return t.object.color=this.color.getHex(),t.object.intensity=this.intensity,t}};var If=new $e,Wp=new U,qp=new U,zo=class{constructor(e){this.camera=e,this.intensity=1,this.bias=0,this.biasNode=null,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new ut(512,512),this.mapType=li,this.map=null,this.mapPass=null,this.matrix=new $e,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new ds,this._frameExtents=new ut(1,1),this._viewportCount=1,this._viewports=[new Pt(0,0,1,1)]}getViewportCount(){return this._viewportCount}getCamera(){return this.camera}getFrustum(){return this._frustum}updateMatrices(e){let t=this.camera;Wp.setFromMatrixPosition(e.matrixWorld),t.position.copy(Wp),qp.setFromMatrixPosition(e.target.matrixWorld),t.lookAt(qp),t.updateMatrixWorld(),this._updateMatrix(t,this.matrix,this._frustum)}_updateMatrix(e,t,n,s){If.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),n.setFromProjectionMatrix(If,e.coordinateSystem,e.reversedDepth);let r=this._frameExtents,a=s?s.z/r.x:1,o=s?s.w/r.y:1,c=s?s.x/r.x:0,l=s?s.y/r.y:0;e.coordinateSystem===Ro||e.reversedDepth?t.set(.5*a,0,0,.5*a+c,0,.5*o,0,.5*o+l,0,0,1,0,0,0,0,1):t.set(.5*a,0,0,.5*a+c,0,.5*o,0,.5*o+l,0,0,.5,.5,0,0,0,1),t.multiply(If)}getViewport(e){return this._viewports[e]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(e){return this.camera=e.camera.clone(),this.intensity=e.intensity,this.bias=e.bias,this.radius=e.radius,this.autoUpdate=e.autoUpdate,this.needsUpdate=e.needsUpdate,this.normalBias=e.normalBias,this.blurSamples=e.blurSamples,this.mapSize.copy(e.mapSize),this.mapType=e.mapType,this.biasNode=e.biasNode,this}clone(){return new this.constructor().copy(this)}toJSON(){let e={};return e.intensity=this.intensity,e.bias=this.bias,e.normalBias=this.normalBias,e.radius=this.radius,e.blurSamples=this.blurSamples,e.mapSize=this.mapSize.toArray(),e.mapType=this.mapType,e.camera=this.camera.toJSON(!1).object,delete e.camera.matrix,e}},hh=new U,uh=new sn,Ss=new U,Vc=class extends gn{constructor(){super(),this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new $e,this.projectionMatrix=new $e,this.projectionMatrixInverse=new $e,this.coordinateSystem=Zi,this._reversedDepth=!1}get reversedDepth(){return this._reversedDepth}copy(e,t){return super.copy(e,t),this.matrixWorldInverse.copy(e.matrixWorldInverse),this.projectionMatrix.copy(e.projectionMatrix),this.projectionMatrixInverse.copy(e.projectionMatrixInverse),this.coordinateSystem=e.coordinateSystem,this}getWorldDirection(e){return super.getWorldDirection(e).negate()}updateMatrixWorld(e){super.updateMatrixWorld(e),this.matrixWorld.decompose(hh,uh,Ss),Ss.x===1&&Ss.y===1&&Ss.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(hh,uh,Ss.set(1,1,1)).invert()}updateWorldMatrix(e,t,n=!1){super.updateWorldMatrix(e,t,n),this.matrixWorld.decompose(hh,uh,Ss),Ss.x===1&&Ss.y===1&&Ss.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(hh,uh,Ss.set(1,1,1)).invert()}clone(){return new this.constructor().copy(this)}},Ur=new U,Xp=new ut,jp=new ut,Pn=class extends Vc{constructor(e=50,t=1,n=.1,s=2e3){super(),this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=e,this.zoom=1,this.near=n,this.far=s,this.focus=10,this.aspect=t,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.fov=e.fov,this.zoom=e.zoom,this.near=e.near,this.far=e.far,this.focus=e.focus,this.aspect=e.aspect,this.view=e.view===null?null:Object.assign({},e.view),this.filmGauge=e.filmGauge,this.filmOffset=e.filmOffset,this}setFocalLength(e){let t=.5*this.getFilmHeight()/e;this.fov=ba*2*Math.atan(t),this.updateProjectionMatrix()}getFocalLength(){let e=Math.tan(Ac*.5*this.fov);return .5*this.getFilmHeight()/e}getEffectiveFOV(){return ba*2*Math.atan(Math.tan(Ac*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(e,t,n){Ur.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),t.set(Ur.x,Ur.y).multiplyScalar(-e/Ur.z),Ur.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),n.set(Ur.x,Ur.y).multiplyScalar(-e/Ur.z)}getViewSize(e,t){return this.getViewBounds(e,Xp,jp),t.subVectors(jp,Xp)}setViewOffset(e,t,n,s,r,a){this.aspect=e/t,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=s,this.view.width=r,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=this.near,t=e*Math.tan(Ac*.5*this.fov)/this.zoom,n=2*t,s=this.aspect*n,r=-.5*s,a=this.view;if(this.view!==null&&this.view.enabled){let c=a.fullWidth,l=a.fullHeight;r+=a.offsetX*s/c,t-=a.offsetY*n/l,s*=a.width/c,n*=a.height/l}let o=this.filmOffset;o!==0&&(r+=e*o/this.getFilmWidth()),this.projectionMatrix.makePerspective(r,r+s,t,t-n,e,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.fov=this.fov,t.object.zoom=this.zoom,t.object.near=this.near,t.object.far=this.far,t.object.focus=this.focus,t.object.aspect=this.aspect,this.view!==null&&(t.object.view=Object.assign({},this.view)),t.object.filmGauge=this.filmGauge,t.object.filmOffset=this.filmOffset,t}},zf=class extends zo{constructor(){super(new Pn(50,1,.5,500)),this.isSpotLightShadow=!0,this.focus=1,this.aspect=1}updateMatrices(e){let t=this.camera,n=ba*2*e.angle*this.focus,s=this.mapSize.width/this.mapSize.height*this.aspect,r=e.distance||t.far;(n!==t.fov||s!==t.aspect||r!==t.far)&&(t.fov=n,t.aspect=s,t.far=r,t.updateProjectionMatrix()),super.updateMatrices(e)}copy(e){return super.copy(e),this.focus=e.focus,this.aspect=e.aspect,this}toJSON(){let e=super.toJSON();return e.focus=this.focus,e.aspect=this.aspect,e}},Wc=class extends ko{constructor(e,t,n=0,s=Math.PI/3,r=0,a=2){super(e,t),this.isSpotLight=!0,this.type="SpotLight",this.position.copy(gn.DEFAULT_UP),this.updateMatrix(),this.target=new gn,this.distance=n,this.angle=s,this.penumbra=r,this.decay=a,this.map=null,this.shadow=new zf}get power(){return this.intensity*Math.PI}set power(e){this.intensity=e/Math.PI}dispose(){super.dispose(),this.shadow.dispose()}copy(e,t){return super.copy(e,t),this.distance=e.distance,this.angle=e.angle,this.penumbra=e.penumbra,this.decay=e.decay,this.target=e.target.clone(),this.map=e.map,this.shadow=e.shadow.clone(),this}toJSON(e){let t=super.toJSON(e);return t.object.distance=this.distance,t.object.angle=this.angle,t.object.decay=this.decay,t.object.penumbra=this.penumbra,t.object.target=this.target.uuid,this.map&&this.map.isTexture&&(t.object.map=this.map.toJSON(e).uuid),t.object.shadow=this.shadow.toJSON(),t}},Hf=class extends zo{constructor(){super(new Pn(90,1,.5,500)),this.isPointLightShadow=!0}},qc=class extends ko{constructor(e,t,n=0,s=2){super(e,t),this.isPointLight=!0,this.type="PointLight",this.distance=n,this.decay=s,this.shadow=new Hf}get power(){return this.intensity*4*Math.PI}set power(e){this.intensity=e/(4*Math.PI)}dispose(){super.dispose(),this.shadow.dispose()}copy(e,t){return super.copy(e,t),this.distance=e.distance,this.decay=e.decay,this.shadow=e.shadow.clone(),this}toJSON(e){let t=super.toJSON(e);return t.object.distance=this.distance,t.object.decay=this.decay,t.object.shadow=this.shadow.toJSON(),t}},wi=class extends Vc{constructor(e=-1,t=1,n=1,s=-1,r=.1,a=2e3){super(),this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=e,this.right=t,this.top=n,this.bottom=s,this.near=r,this.far=a,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.left=e.left,this.right=e.right,this.top=e.top,this.bottom=e.bottom,this.near=e.near,this.far=e.far,this.zoom=e.zoom,this.view=e.view===null?null:Object.assign({},e.view),this}setViewOffset(e,t,n,s,r,a){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=s,this.view.width=r,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=(this.right-this.left)/(2*this.zoom),t=(this.top-this.bottom)/(2*this.zoom),n=(this.right+this.left)/2,s=(this.top+this.bottom)/2,r=n-e,a=n+e,o=s+t,c=s-t;if(this.view!==null&&this.view.enabled){let l=(this.right-this.left)/this.view.fullWidth/this.zoom,h=(this.top-this.bottom)/this.view.fullHeight/this.zoom;r+=l*this.view.offsetX,a=r+l*this.view.width,o-=h*this.view.offsetY,c=o-h*this.view.height}this.projectionMatrix.makeOrthographic(r,a,o,c,this.near,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.zoom=this.zoom,t.object.left=this.left,t.object.right=this.right,t.object.top=this.top,t.object.bottom=this.bottom,t.object.near=this.near,t.object.far=this.far,this.view!==null&&(t.object.view=Object.assign({},this.view)),t}},Gf=class extends zo{constructor(){super(new wi(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}},Ea=class extends ko{constructor(e,t){super(e,t),this.isDirectionalLight=!0,this.type="DirectionalLight",this.position.copy(gn.DEFAULT_UP),this.updateMatrix(),this.target=new gn,this.shadow=new Gf}dispose(){super.dispose(),this.shadow.dispose()}copy(e){return super.copy(e),this.target=e.target.clone(),this.shadow=e.shadow.clone(),this}toJSON(e){let t=super.toJSON(e);return t.object.shadow=this.shadow.toJSON(),t.object.target=this.target.uuid,t}};var fr=class{static extractUrlBase(e){let t=e.lastIndexOf("/");return t===-1?"./":e.slice(0,t+1)}static resolveURL(e,t){return typeof e!="string"||e===""?"":(/^https?:\/\//i.test(t)&&/^\//.test(e)&&(t=t.replace(/(^https?:\/\/[^\/]+).*/i,"$1")),/^(https?:)?\/\//i.test(e)||/^data:.*,.*$/i.test(e)||/^blob:.*$/i.test(e)?e:t+e)}};var Df=new WeakMap,Xc=class extends Ps{constructor(e){super(e),this.isImageBitmapLoader=!0,typeof createImageBitmap>"u"&&dt("ImageBitmapLoader: createImageBitmap() not supported."),typeof fetch>"u"&&dt("ImageBitmapLoader: fetch() not supported."),this.options={premultiplyAlpha:"none"},this._abortController=new AbortController}setOptions(e){return this.options=e,this}load(e,t,n,s){e===void 0&&(e=""),this.path!==void 0&&(e=this.path+e),e=this.manager.resolveURL(e);let r=this,a=ws.get(`image-bitmap:${e}`);if(a!==void 0){if(r.manager.itemStart(e),a.then){a.then(l=>{Df.has(a)===!0?(s&&s(Df.get(a)),r.manager.itemError(e),r.manager.itemEnd(e)):(t&&t(l),r.manager.itemEnd(e))});return}setTimeout(function(){t&&t(a),r.manager.itemEnd(e)},0);return}let o={};o.credentials=this.withCredentials||this.crossOrigin!=="anonymous"?"include":"same-origin",o.headers=this.requestHeader,o.priority=this.priority,o.cache=this.cache,o.signal=typeof AbortSignal.any=="function"?AbortSignal.any([this._abortController.signal,this.manager.abortController.signal]):this._abortController.signal;let c=fetch(e,o).then(function(l){return l.blob()}).then(function(l){return createImageBitmap(l,Object.assign({},r.options,{colorSpaceConversion:"none"}))}).then(function(l){return ws.add(`image-bitmap:${e}`,l),t&&t(l),r.manager.itemEnd(e),l}).catch(function(l){s&&s(l),Df.set(c,l),ws.remove(`image-bitmap:${e}`),r.manager.itemError(e),r.manager.itemEnd(e)});ws.add(`image-bitmap:${e}`,c),r.manager.itemStart(e)}abort(){return this._abortController.abort(),this._abortController=new AbortController,this}};var So=-90,wo=1,Ho=class extends gn{constructor(e,t,n){super(),this.type="CubeCamera",this.renderTarget=n,this.coordinateSystem=null,this.activeMipmapLevel=0;let s=new Pn(So,wo,e,t);s.layers=this.layers,this.add(s);let r=new Pn(So,wo,e,t);r.layers=this.layers,this.add(r);let a=new Pn(So,wo,e,t);a.layers=this.layers,this.add(a);let o=new Pn(So,wo,e,t);o.layers=this.layers,this.add(o);let c=new Pn(So,wo,e,t);c.layers=this.layers,this.add(c);let l=new Pn(So,wo,e,t);l.layers=this.layers,this.add(l)}updateCoordinateSystem(){let e=this.coordinateSystem,t=this.children.concat(),[n,s,r,a,o,c]=t;for(let l of t)this.remove(l);if(e===Zi)n.up.set(0,1,0),n.lookAt(1,0,0),s.up.set(0,1,0),s.lookAt(-1,0,0),r.up.set(0,0,-1),r.lookAt(0,1,0),a.up.set(0,0,1),a.lookAt(0,-1,0),o.up.set(0,1,0),o.lookAt(0,0,1),c.up.set(0,1,0),c.lookAt(0,0,-1);else if(e===Ro)n.up.set(0,-1,0),n.lookAt(-1,0,0),s.up.set(0,-1,0),s.lookAt(1,0,0),r.up.set(0,0,1),r.lookAt(0,1,0),a.up.set(0,0,-1),a.lookAt(0,-1,0),o.up.set(0,-1,0),o.lookAt(0,0,1),c.up.set(0,-1,0),c.lookAt(0,0,-1);else throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+e);for(let l of t)this.add(l),l.updateMatrixWorld()}update(e,t){this.parent===null&&this.updateMatrixWorld();let{renderTarget:n,activeMipmapLevel:s}=this;this.coordinateSystem!==e.coordinateSystem&&(this.coordinateSystem=e.coordinateSystem,this.updateCoordinateSystem());let[r,a,o,c,l,h]=this.children,u=e.getRenderTarget(),f=e.getActiveCubeFace(),d=e.getActiveMipmapLevel(),m=e.xr.enabled;e.xr.enabled=!1;let x=n.texture.mipmapsAutoUpdate;n.texture.mipmapsAutoUpdate=!1;let g=!1;e.isWebGLRenderer===!0?g=e.state.buffers.depth.getReversed():g=e.reversedDepthBuffer,e.setRenderTarget(n,0,s),g&&e.autoClear===!1&&e.clearDepth(),e.render(t,r),e.setRenderTarget(n,1,s),g&&e.autoClear===!1&&e.clearDepth(),e.render(t,a),e.setRenderTarget(n,2,s),g&&e.autoClear===!1&&e.clearDepth(),e.render(t,o),e.setRenderTarget(n,3,s),g&&e.autoClear===!1&&e.clearDepth(),e.render(t,c),e.setRenderTarget(n,4,s),g&&e.autoClear===!1&&e.clearDepth(),e.render(t,l),n.texture.mipmapsAutoUpdate=x,e.setRenderTarget(n,5,s),g&&e.autoClear===!1&&e.clearDepth(),e.render(t,h),e.setRenderTarget(u,f,d),e.xr.enabled=m,n.texture.needsPMREMUpdate=!0}},Uh=class extends Pn{constructor(e=[]){super(),this.isArrayCamera=!0,this.isMultiViewCamera=!1,this.cameras=e,this.perCameraFrustumCulled=!1}};var Md="\\[\\]\\.:\\/",l1=new RegExp("["+Md+"]","g"),Sd="[^"+Md+"]",h1="[^"+Md.replace("\\.","")+"]",u1=/((?:WC+[\/:])*)/.source.replace("WC",Sd),f1=/(WCOD+)?/.source.replace("WCOD",h1),d1=/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",Sd),p1=/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",Sd),m1=new RegExp("^"+u1+f1+d1+p1+"$"),g1=["material","materials","bones","map"],Vf=class{constructor(e,t,n){let s=n||en.parseTrackName(t);this._targetGroup=e,this._bindings=e.subscribe_(t,s)}getValue(e,t){this.bind();let n=this._targetGroup.nCachedObjects_,s=this._bindings[n];s!==void 0&&s.getValue(e,t)}setValue(e,t){let n=this._bindings;for(let s=this._targetGroup.nCachedObjects_,r=n.length;s!==r;++s)n[s].setValue(e,t)}bind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].bind()}unbind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].unbind()}},en=class i{constructor(e,t,n){this.path=t,this.parsedPath=n||i.parseTrackName(t),this.node=i.findNode(e,this.parsedPath.nodeName),this.rootNode=e,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(e,t,n){return e&&e.isAnimationObjectGroup?new i.Composite(e,t,n):new i(e,t,n)}static sanitizeNodeName(e){return e.replace(/\s/g,"_").replace(l1,"")}static parseTrackName(e){let t=m1.exec(e);if(t===null)throw new Error("THREE.PropertyBinding: Cannot parse trackName: "+e);let n={nodeName:t[2],objectName:t[3],objectIndex:t[4],propertyName:t[5],propertyIndex:t[6]},s=n.nodeName&&n.nodeName.lastIndexOf(".");if(s!==void 0&&s!==-1){let r=n.nodeName.substring(s+1);g1.indexOf(r)!==-1&&(n.nodeName=n.nodeName.substring(0,s),n.objectName=r)}if(n.propertyName===null||n.propertyName.length===0)throw new Error("THREE.PropertyBinding: can not parse propertyName from trackName: "+e);return n}static findNode(e,t){if(t===void 0||t===""||t==="."||t===-1||t===e.name||t===e.uuid)return e;if(e.skeleton){let n=e.skeleton.getBoneByName(t);if(n!==void 0)return n}if(e.children){let n=function(r){for(let a=0;a<r.length;a++){let o=r[a];if(o.name===t||o.uuid===t)return o;let c=n(o.children);if(c)return c}return null},s=n(e.children);if(s)return s}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(e,t){e[t]=this.targetObject[this.propertyName]}_getValue_array(e,t){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)e[t++]=n[s]}_getValue_arrayElement(e,t){e[t]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(e,t){this.resolvedProperty.toArray(e,t)}_setValue_direct(e,t){this.targetObject[this.propertyName]=e[t]}_setValue_direct_setNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(e,t){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)n[s]=e[t++]}_setValue_array_setNeedsUpdate(e,t){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)n[s]=e[t++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(e,t){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)n[s]=e[t++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(e,t){this.resolvedProperty[this.propertyIndex]=e[t]}_setValue_arrayElement_setNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(e,t){this.resolvedProperty.fromArray(e,t)}_setValue_fromArray_setNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(e,t){this.bind(),this.getValue(e,t)}_setValue_unbound(e,t){this.bind(),this.setValue(e,t)}bind(){let e=this.node,t=this.parsedPath,n=t.objectName,s=t.propertyName,r=t.propertyIndex;if(e||(e=i.findNode(this.rootNode,t.nodeName),this.node=e),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!e){dt("PropertyBinding: No target node found for track: "+this.path+".");return}if(n){let l=t.objectIndex;switch(n){case"materials":if(!e.material){wt("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!e.material.materials){wt("PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",this);return}e=e.material.materials;break;case"bones":if(!e.skeleton){wt("PropertyBinding: Can not bind to bones as node does not have a skeleton.",this);return}e=e.skeleton.bones;for(let h=0;h<e.length;h++)if(e[h].name===l){l=h;break}break;case"map":if("map"in e){e=e.map;break}if(!e.material){wt("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!e.material.map){wt("PropertyBinding: Can not bind to material.map as node.material does not have a map.",this);return}e=e.material.map;break;default:if(e[n]===void 0){wt("PropertyBinding: Can not bind to objectName of node undefined.",this);return}e=e[n]}if(l!==void 0){if(e[l]===void 0){wt("PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",this,e);return}e=e[l]}}let a=e[s];if(a===void 0){let l=t.nodeName;wt("PropertyBinding: Trying to update property for track: "+l+"."+s+" but it wasn't found.",e);return}let o=this.Versioning.None;this.targetObject=e,e.isMaterial===!0?o=this.Versioning.NeedsUpdate:e.isObject3D===!0&&(o=this.Versioning.MatrixWorldNeedsUpdate);let c=this.BindingType.Direct;if(r!==void 0){if(s==="morphTargetInfluences"){if(!e.geometry){wt("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",this);return}if(!e.geometry.morphAttributes){wt("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",this);return}e.morphTargetDictionary[r]!==void 0&&(r=e.morphTargetDictionary[r])}c=this.BindingType.ArrayElement,this.resolvedProperty=a,this.propertyIndex=r}else a.fromArray!==void 0&&a.toArray!==void 0?(c=this.BindingType.HasFromToArray,this.resolvedProperty=a):Array.isArray(a)?(c=this.BindingType.EntireArray,this.resolvedProperty=a):this.propertyName=s;this.getValue=this.GetterByBindingType[c],this.setValue=this.SetterByBindingTypeAndVersioning[c][o]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};en.Composite=Vf;en.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3};en.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2};en.prototype.GetterByBindingType=[en.prototype._getValue_direct,en.prototype._getValue_array,en.prototype._getValue_arrayElement,en.prototype._getValue_toArray];en.prototype.SetterByBindingTypeAndVersioning=[[en.prototype._setValue_direct,en.prototype._setValue_direct_setNeedsUpdate,en.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[en.prototype._setValue_array,en.prototype._setValue_array_setNeedsUpdate,en.prototype._setValue_array_setMatrixWorldNeedsUpdate],[en.prototype._setValue_arrayElement,en.prototype._setValue_arrayElement_setNeedsUpdate,en.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[en.prototype._setValue_fromArray,en.prototype._setValue_fromArray_setNeedsUpdate,en.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];var jS=new Float32Array(1);var Wf=class{static{this.prototype.isMatrix2=!0}constructor(e,t,n,s){this.elements=[1,0,0,1],e!==void 0&&this.set(e,t,n,s)}identity(){return this.set(1,0,0,1),this}fromArray(e,t=0){for(let n=0;n<4;n++)this.elements[n]=e[n+t];return this}set(e,t,n,s){let r=this.elements;return r[0]=e,r[2]=t,r[1]=n,r[3]=s,this}};function wd(i,e,t,n){let s=b1(n);switch(t){case ld:return i*e;case jo:return i*e/s.components*s.byteLength;case Vh:return i*e/s.components*s.byteLength;case Gr:return i*e*2/s.components*s.byteLength;case Wh:return i*e*2/s.components*s.byteLength;case hd:return i*e*3/s.components*s.byteLength;case bn:return i*e*4/s.components*s.byteLength;case qh:return i*e*4/s.components*s.byteLength;case Kc:case Yc:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*8;case Jc:case Zc:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*16;case jh:case Yh:return Math.max(i,16)*Math.max(e,8)/4;case Xh:case Kh:return Math.max(i,8)*Math.max(e,8)/2;case Jh:case Zh:case Qh:case eu:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*8;case $h:case $c:case tu:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*16;case nu:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*16;case iu:return Math.floor((i+4)/5)*Math.floor((e+3)/4)*16;case su:return Math.floor((i+4)/5)*Math.floor((e+4)/5)*16;case ru:return Math.floor((i+5)/6)*Math.floor((e+4)/5)*16;case au:return Math.floor((i+5)/6)*Math.floor((e+5)/6)*16;case ou:return Math.floor((i+7)/8)*Math.floor((e+4)/5)*16;case cu:return Math.floor((i+7)/8)*Math.floor((e+5)/6)*16;case lu:return Math.floor((i+7)/8)*Math.floor((e+7)/8)*16;case hu:return Math.floor((i+9)/10)*Math.floor((e+4)/5)*16;case uu:return Math.floor((i+9)/10)*Math.floor((e+5)/6)*16;case fu:return Math.floor((i+9)/10)*Math.floor((e+7)/8)*16;case du:return Math.floor((i+9)/10)*Math.floor((e+9)/10)*16;case pu:return Math.floor((i+11)/12)*Math.floor((e+9)/10)*16;case mu:return Math.floor((i+11)/12)*Math.floor((e+11)/12)*16;case gu:case bu:case xu:return Math.ceil(i/4)*Math.ceil(e/4)*16;case vu:case _u:return Math.ceil(i/4)*Math.ceil(e/4)*8;case Qc:case yu:return Math.ceil(i/4)*Math.ceil(e/4)*16}throw new Error(`Unable to determine texture byte length for ${t} format.`)}function b1(i){switch(i){case li:case rd:return{byteLength:1,components:1};case Xo:case ad:case hi:return{byteLength:2,components:1};case Hh:case Gh:return{byteLength:2,components:4};case Ei:case zh:case Wi:return{byteLength:4,components:1};case od:case cd:return{byteLength:4,components:3}}throw new Error(`THREE.TextureUtils: Unknown texture type ${i}.`)}typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:"187"}}));typeof window<"u"&&(window.__THREE__?dt("WARNING: Multiple instances of Three.js being imported."):window.__THREE__="187");function ig(){let i=null,e=!1,t=null,n=null;function s(r,a){n=i.requestAnimationFrame(s),t(r,a)}return{start:function(){e!==!0&&t!==null&&i!==null&&(n=i.requestAnimationFrame(s),e=!0)},stop:function(){i!==null&&i.cancelAnimationFrame(n),e=!1},setAnimationLoop:function(r){t=r},setContext:function(r){i=r}}}function v1(i){let e=new WeakMap;function t(o,c){let l=o.array,h=o.usage,u=l.byteLength,f=i.createBuffer();i.bindBuffer(c,f),i.bufferData(c,l,h),o.onUploadCallback();let d;if(l instanceof Float32Array)d=i.FLOAT;else if(typeof Float16Array<"u"&&l instanceof Float16Array)d=i.HALF_FLOAT;else if(l instanceof Uint16Array)o.isFloat16BufferAttribute?d=i.HALF_FLOAT:d=i.UNSIGNED_SHORT;else if(l instanceof Int16Array)d=i.SHORT;else if(l instanceof Uint32Array)d=i.UNSIGNED_INT;else if(l instanceof Int32Array)d=i.INT;else if(l instanceof Int8Array)d=i.BYTE;else if(l instanceof Uint8Array)d=i.UNSIGNED_BYTE;else if(l instanceof Uint8ClampedArray)d=i.UNSIGNED_BYTE;else throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: "+l);return{buffer:f,type:d,bytesPerElement:l.BYTES_PER_ELEMENT,version:o.version,size:u}}function n(o,c,l){let h=c.array,u=c.updateRanges;if(i.bindBuffer(l,o),u.length===0)i.bufferSubData(l,0,h);else{u.sort((d,m)=>d.start-m.start);let f=0;for(let d=1;d<u.length;d++){let m=u[f],x=u[d];x.start<=m.start+m.count+1?m.count=Math.max(m.count,x.start+x.count-m.start):(++f,u[f]=x)}u.length=f+1;for(let d=0,m=u.length;d<m;d++){let x=u[d];i.bufferSubData(l,x.start*h.BYTES_PER_ELEMENT,h,x.start,x.count)}c.clearUpdateRanges()}c.onUploadCallback()}function s(o){return o.isInterleavedBufferAttribute&&(o=o.data),e.get(o)}function r(o){o.isInterleavedBufferAttribute&&(o=o.data);let c=e.get(o);c&&(i.deleteBuffer(c.buffer),e.delete(o))}function a(o,c){if(o.isInterleavedBufferAttribute&&(o=o.data),o.isGLBufferAttribute){let h=e.get(o);(!h||h.version<o.version)&&e.set(o,{buffer:o.buffer,type:o.type,bytesPerElement:o.elementSize,version:o.version});return}let l=e.get(o);if(l===void 0)e.set(o,t(o,c));else if(l.version<o.version){if(l.size!==o.array.byteLength)throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");n(l.buffer,o,c),l.version=o.version}}return{get:s,remove:r,update:a}}var _1=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,y1=`#ifdef USE_ALPHAHASH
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
#endif`,M1=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,S1=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,w1=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,E1=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,T1=`#ifdef USE_AOMAP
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
#endif`,A1=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,R1=`#ifdef USE_BATCHING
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
#endif`,C1=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,P1=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,I1=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,D1=`float G_BlinnPhong_Implicit( ) {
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
} // validated`,L1=`#ifdef USE_IRIDESCENCE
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
#endif`,F1=`#ifdef USE_BUMPMAP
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
#endif`,N1=`#if NUM_CLIPPING_PLANES > 0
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
#endif`,U1=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,O1=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,B1=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,k1=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`,z1=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`,H1=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,G1=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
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
#endif`,V1=`#define PI 3.141592653589793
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
} // validated`,W1=`vec3 transformedNormal = objectNormal;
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
#endif`,q1=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,X1=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,j1=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,K1=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,Y1="gl_FragColor = linearToOutputTexel( gl_FragColor );",J1=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,Z1=`#ifdef USE_ENVMAP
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
#endif`,$1=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	uniform samplerCube envMap;
	#ifdef ENVMAP_TYPE_PMREM
		float roughnessToMip( const in float roughness ) {
			float r = clamp( roughness, 0.0, 1.0 );
			return ENVMAP_MAX_LOD * r * ( 2.0 - r );
		}
	#endif
#endif`,Q1=`#ifdef USE_ENVMAP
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
#endif`,ex=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,tx=`#ifdef USE_ENVMAP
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
#endif`,nx=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,ix=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,sx=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,rx=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,ax=`#ifdef USE_GRADIENTMAP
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
}`,ox=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,cx=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,lx=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,hx=`uniform bool receiveShadow;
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
#include <lightprobes_pars_fragment>`,ux=`#ifdef USE_ENVMAP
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
#endif`,fx=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,dx=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,px=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,mx=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,gx=`PhysicalMaterial material;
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
#endif`,bx=`uniform sampler2D dfgLUT;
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
}`,xx=`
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
#endif`,vx=`#if defined( RE_IndirectDiffuse )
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
#endif`,_x=`#if defined( RE_IndirectDiffuse )
	#if defined( LAMBERT ) || defined( PHONG )
		irradiance += iblIrradiance;
	#endif
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,yx=`#if NUM_LIGHT_PROBE_GRIDS > 0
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
#endif`,Mx=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,Sx=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,wx=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,Ex=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,Tx=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,Ax=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,Rx=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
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
#endif`,Cx=`#if defined( USE_POINTS_UV )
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
#endif`,Px=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,Ix=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,Dx=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,Lx=`#if defined( USE_MORPHCOLORS )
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
#endif`,Fx=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Nx=`#ifdef USE_MORPHTARGETS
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
#endif`,Ux=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Ox=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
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
vec3 nonPerturbedNormal = normal;`,Bx=`#ifdef USE_NORMALMAP_OBJECTSPACE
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
#endif`,kx=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,zx=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Hx=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif`,Gx=`#ifdef USE_NORMALMAP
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
#endif`,Vx=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,Wx=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,qx=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,Xx=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,jx=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,Kx=`vec3 packNormalToRGB( const in vec3 normal ) {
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
}`,Yx=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,Jx=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,Zx=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,$x=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,Qx=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,ev=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,tv=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,nv=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,iv=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_SUN_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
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
#endif`,sv=`float getShadowMask() {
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
}`,rv=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,av=`#ifdef USE_SKINNING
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
#endif`,ov=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,cv=`#ifdef USE_SKINNING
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
#endif`,lv=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,hv=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,uv=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,fv=`#ifndef saturate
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
vec3 CustomToneMapping( vec3 color ) { return color; }`,dv=`#ifdef USE_TRANSMISSION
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
#endif`,pv=`#ifdef USE_TRANSMISSION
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
#endif`,mv=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,gv=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,bv=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,xv=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,vv=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,_v=`uniform sampler2D t2D;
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
}`,yv=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Mv=`uniform float backgroundBlurriness;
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
}`,Sv=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,wv=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Ev=`#include <common>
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
}`,Tv=`#if DEPTH_PACKING == 3200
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
}`,Av=`#define DISTANCE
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
}`,Rv=`#define DISTANCE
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
}`,Cv=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,Pv=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Iv=`uniform float scale;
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
}`,Dv=`uniform vec3 diffuse;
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
}`,Lv=`#include <common>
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
}`,Fv=`uniform vec3 diffuse;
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
}`,Nv=`#define LAMBERT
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
}`,Uv=`#define LAMBERT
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
}`,Ov=`#define MATCAP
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
}`,Bv=`#define MATCAP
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
}`,kv=`#define NORMAL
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
}`,zv=`#define NORMAL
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
}`,Hv=`#define PHONG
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
}`,Gv=`#define PHONG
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
}`,Vv=`#define STANDARD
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
}`,Wv=`#define STANDARD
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
}`,qv=`#define TOON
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
}`,Xv=`#define TOON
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
}`,jv=`uniform float size;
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
}`,Kv=`uniform vec3 diffuse;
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
}`,Yv=`#include <common>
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
}`,Jv=`uniform vec3 color;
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
}`,Zv=`uniform float rotation;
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
}`,$v=`uniform vec3 diffuse;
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
}`,Rt={alphahash_fragment:_1,alphahash_pars_fragment:y1,alphamap_fragment:M1,alphamap_pars_fragment:S1,alphatest_fragment:w1,alphatest_pars_fragment:E1,aomap_fragment:T1,aomap_pars_fragment:A1,batching_pars_vertex:R1,batching_vertex:C1,begin_vertex:P1,beginnormal_vertex:I1,bsdfs:D1,iridescence_fragment:L1,bumpmap_pars_fragment:F1,clipping_planes_fragment:N1,clipping_planes_pars_fragment:U1,clipping_planes_pars_vertex:O1,clipping_planes_vertex:B1,color_fragment:k1,color_pars_fragment:z1,color_pars_vertex:H1,color_vertex:G1,common:V1,defaultnormal_vertex:W1,displacementmap_pars_vertex:q1,displacementmap_vertex:X1,emissivemap_fragment:j1,emissivemap_pars_fragment:K1,colorspace_fragment:Y1,colorspace_pars_fragment:J1,envmap_fragment:Z1,envmap_common_pars_fragment:$1,envmap_pars_fragment:Q1,envmap_pars_vertex:ex,envmap_physical_pars_fragment:ux,envmap_vertex:tx,fog_vertex:nx,fog_pars_vertex:ix,fog_fragment:sx,fog_pars_fragment:rx,gradientmap_pars_fragment:ax,lightmap_pars_fragment:ox,lights_lambert_fragment:cx,lights_lambert_pars_fragment:lx,lights_pars_begin:hx,lights_toon_fragment:fx,lights_toon_pars_fragment:dx,lights_phong_fragment:px,lights_phong_pars_fragment:mx,lights_physical_fragment:gx,lights_physical_pars_fragment:bx,lights_fragment_begin:xx,lights_fragment_maps:vx,lights_fragment_end:_x,lightprobes_pars_fragment:yx,logdepthbuf_fragment:Mx,logdepthbuf_pars_fragment:Sx,logdepthbuf_pars_vertex:wx,logdepthbuf_vertex:Ex,map_fragment:Tx,map_pars_fragment:Ax,map_particle_fragment:Rx,map_particle_pars_fragment:Cx,metalnessmap_fragment:Px,metalnessmap_pars_fragment:Ix,morphinstance_vertex:Dx,morphcolor_vertex:Lx,morphnormal_vertex:Fx,morphtarget_pars_vertex:Nx,morphtarget_vertex:Ux,normal_fragment_begin:Ox,normal_fragment_maps:Bx,normal_pars_fragment:kx,normal_pars_vertex:zx,normal_vertex:Hx,normalmap_pars_fragment:Gx,clearcoat_normal_fragment_begin:Vx,clearcoat_normal_fragment_maps:Wx,clearcoat_pars_fragment:qx,iridescence_pars_fragment:Xx,opaque_fragment:jx,packing:Kx,premultiplied_alpha_fragment:Yx,project_vertex:Jx,dithering_fragment:Zx,dithering_pars_fragment:$x,roughnessmap_fragment:Qx,roughnessmap_pars_fragment:ev,shadowmap_pars_fragment:tv,shadowmap_pars_vertex:nv,shadowmap_vertex:iv,shadowmask_pars_fragment:sv,skinbase_vertex:rv,skinning_pars_vertex:av,skinning_vertex:ov,skinnormal_vertex:cv,specularmap_fragment:lv,specularmap_pars_fragment:hv,tonemapping_fragment:uv,tonemapping_pars_fragment:fv,transmission_fragment:dv,transmission_pars_fragment:pv,uv_pars_fragment:mv,uv_pars_vertex:gv,uv_vertex:bv,worldpos_vertex:xv,background_vert:vv,background_frag:_v,backgroundCube_vert:yv,backgroundCube_frag:Mv,cube_vert:Sv,cube_frag:wv,depth_vert:Ev,depth_frag:Tv,distance_vert:Av,distance_frag:Rv,equirect_vert:Cv,equirect_frag:Pv,linedashed_vert:Iv,linedashed_frag:Dv,meshbasic_vert:Lv,meshbasic_frag:Fv,meshlambert_vert:Nv,meshlambert_frag:Uv,meshmatcap_vert:Ov,meshmatcap_frag:Bv,meshnormal_vert:kv,meshnormal_frag:zv,meshphong_vert:Hv,meshphong_frag:Gv,meshphysical_vert:Vv,meshphysical_frag:Wv,meshtoon_vert:qv,meshtoon_frag:Xv,points_vert:jv,points_frag:Kv,shadow_vert:Yv,shadow_frag:Jv,sprite_vert:Zv,sprite_frag:$v},Ke={common:{diffuse:{value:new at(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new Mt},alphaMap:{value:null},alphaMapTransform:{value:new Mt},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new Mt}},envmap:{envMap:{value:null},envMapRotation:{value:new Mt},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new Mt}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new Mt}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new Mt},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new Mt},normalScale:{value:new ut(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new Mt},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new Mt}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new Mt}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new Mt}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new at(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]}},points:{diffuse:{value:new at(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new Mt},alphaTest:{value:0},uvTransform:{value:new Mt}},sprite:{diffuse:{value:new at(16777215)},opacity:{value:1},center:{value:new ut(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new Mt},alphaMap:{value:null},alphaMapTransform:{value:new Mt},alphaTest:{value:0}}},Fs={basic:{uniforms:ui([Ke.common,Ke.specularmap,Ke.envmap,Ke.aomap,Ke.lightmap,Ke.fog]),vertexShader:Rt.meshbasic_vert,fragmentShader:Rt.meshbasic_frag},lambert:{uniforms:ui([Ke.common,Ke.specularmap,Ke.envmap,Ke.aomap,Ke.lightmap,Ke.emissivemap,Ke.bumpmap,Ke.normalmap,Ke.displacementmap,Ke.fog,Ke.lights,{emissive:{value:new at(0)},envMapIntensity:{value:1}}]),vertexShader:Rt.meshlambert_vert,fragmentShader:Rt.meshlambert_frag},phong:{uniforms:ui([Ke.common,Ke.specularmap,Ke.envmap,Ke.aomap,Ke.lightmap,Ke.emissivemap,Ke.bumpmap,Ke.normalmap,Ke.displacementmap,Ke.fog,Ke.lights,{emissive:{value:new at(0)},specular:{value:new at(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:Rt.meshphong_vert,fragmentShader:Rt.meshphong_frag},standard:{uniforms:ui([Ke.common,Ke.envmap,Ke.aomap,Ke.lightmap,Ke.emissivemap,Ke.bumpmap,Ke.normalmap,Ke.displacementmap,Ke.roughnessmap,Ke.metalnessmap,Ke.fog,Ke.lights,{emissive:{value:new at(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:Rt.meshphysical_vert,fragmentShader:Rt.meshphysical_frag},toon:{uniforms:ui([Ke.common,Ke.aomap,Ke.lightmap,Ke.emissivemap,Ke.bumpmap,Ke.normalmap,Ke.displacementmap,Ke.gradientmap,Ke.fog,Ke.lights,{emissive:{value:new at(0)}}]),vertexShader:Rt.meshtoon_vert,fragmentShader:Rt.meshtoon_frag},matcap:{uniforms:ui([Ke.common,Ke.bumpmap,Ke.normalmap,Ke.displacementmap,Ke.fog,{matcap:{value:null}}]),vertexShader:Rt.meshmatcap_vert,fragmentShader:Rt.meshmatcap_frag},points:{uniforms:ui([Ke.points,Ke.fog]),vertexShader:Rt.points_vert,fragmentShader:Rt.points_frag},dashed:{uniforms:ui([Ke.common,Ke.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:Rt.linedashed_vert,fragmentShader:Rt.linedashed_frag},depth:{uniforms:ui([Ke.common,Ke.displacementmap]),vertexShader:Rt.depth_vert,fragmentShader:Rt.depth_frag},normal:{uniforms:ui([Ke.common,Ke.bumpmap,Ke.normalmap,Ke.displacementmap,{opacity:{value:1}}]),vertexShader:Rt.meshnormal_vert,fragmentShader:Rt.meshnormal_frag},sprite:{uniforms:ui([Ke.sprite,Ke.fog]),vertexShader:Rt.sprite_vert,fragmentShader:Rt.sprite_frag},background:{uniforms:{uvTransform:{value:new Mt},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:Rt.background_vert,fragmentShader:Rt.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new Mt}},vertexShader:Rt.backgroundCube_vert,fragmentShader:Rt.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:Rt.cube_vert,fragmentShader:Rt.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:Rt.equirect_vert,fragmentShader:Rt.equirect_frag},distance:{uniforms:ui([Ke.common,Ke.displacementmap,{referencePosition:{value:new U},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:Rt.distance_vert,fragmentShader:Rt.distance_frag},shadow:{uniforms:ui([Ke.lights,Ke.fog,{color:{value:new at(0)},opacity:{value:1}}]),vertexShader:Rt.shadow_vert,fragmentShader:Rt.shadow_frag}};Fs.physical={uniforms:ui([Fs.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new Mt},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new Mt},clearcoatNormalScale:{value:new ut(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new Mt},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new Mt},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new Mt},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new Mt},sheen:{value:0},sheenColor:{value:new at(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new Mt},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new Mt},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new Mt},transmissionSamplerSize:{value:new ut},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new Mt},attenuationDistance:{value:0},attenuationColor:{value:new at(0)},specularColor:{value:new at(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new Mt},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new Mt},anisotropyVector:{value:new ut},anisotropyMap:{value:null},anisotropyMapTransform:{value:new Mt}}]),vertexShader:Rt.meshphysical_vert,fragmentShader:Rt.meshphysical_frag};var Eu={r:0,b:0,g:0},Qv=new $e,sg=new Mt;sg.set(-1,0,0,0,1,0,0,0,1);function e_(i,e,t,n,s,r){let a=new at(0),o=s===!0?0:1,c,l,h=null,u=0,f=null;function d(b){let y=b.isScene===!0?b.background:null;if(y&&y.isTexture){let _=b.backgroundBlurriness>0;y=e.get(y,_)}return y}function m(b){let y=!1,_=d(b);_===null?g(a,o):_&&_.isColor&&(g(_,1),y=!0);let S=i.xr.getEnvironmentBlendMode();S==="additive"?t.buffers.color.setClear(0,0,0,1,r):S==="alpha-blend"&&t.buffers.color.setClear(0,0,0,0,r),(i.autoClear||y)&&(t.buffers.depth.setTest(!0),t.buffers.depth.setMask(!0),t.buffers.color.setMask(!0),i.clear(i.autoClearColor,i.autoClearDepth,i.autoClearStencil))}function x(b,y){let _=d(y);_&&_.isCubeTexture?(l===void 0&&(l=new kt(new Qi(1,1,1),new on({name:"BackgroundCubeMaterial",uniforms:Ia(Fs.backgroundCube.uniforms),vertexShader:Fs.backgroundCube.vertexShader,fragmentShader:Fs.backgroundCube.fragmentShader,side:ti,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),l.geometry.deleteAttribute("normal"),l.geometry.deleteAttribute("uv"),l.onBeforeRender=function(S,T,v){this.matrixWorld.copyPosition(v.matrixWorld)},Object.defineProperty(l.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),n.update(l)),l.material.uniforms.envMap.value=_,l.material.uniforms.backgroundBlurriness.value=y.backgroundBlurriness,l.material.uniforms.backgroundIntensity.value=y.backgroundIntensity,l.material.uniforms.backgroundRotation.value.setFromMatrix4(Qv.makeRotationFromEuler(y.backgroundRotation)).transpose(),_.isRenderTargetTexture===!1&&l.material.uniforms.backgroundRotation.value.premultiply(sg),l.material.toneMapped=It.getTransfer(_.colorSpace)!==Yt,(h!==_||u!==_.version||f!==i.toneMapping)&&(l.material.needsUpdate=!0,h=_,u=_.version,f=i.toneMapping),l.layers.enableAll(),b.unshift(l,l.geometry,l.material,0,0,null)):_&&_.isTexture&&(c===void 0&&(c=new kt(new As(2,2),new on({name:"BackgroundMaterial",uniforms:Ia(Fs.background.uniforms),vertexShader:Fs.background.vertexShader,fragmentShader:Fs.background.fragmentShader,side:Is,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),c.geometry.deleteAttribute("normal"),Object.defineProperty(c.material,"map",{get:function(){return this.uniforms.t2D.value}}),n.update(c)),c.material.uniforms.t2D.value=_,c.material.uniforms.backgroundIntensity.value=y.backgroundIntensity,c.material.toneMapped=It.getTransfer(_.colorSpace)!==Yt,_.matrixAutoUpdate===!0&&_.updateMatrix(),c.material.uniforms.uvTransform.value.copy(_.matrix),(h!==_||u!==_.version||f!==i.toneMapping)&&(c.material.needsUpdate=!0,h=_,u=_.version,f=i.toneMapping),c.layers.enableAll(),b.unshift(c,c.geometry,c.material,0,0,null))}function g(b,y){b.getRGB(Eu,yd(i)),t.buffers.color.setClear(Eu.r,Eu.g,Eu.b,y,r)}function p(){l!==void 0&&(l.geometry.dispose(),l.material.dispose(),l=void 0),c!==void 0&&(c.geometry.dispose(),c.material.dispose(),c=void 0)}return{getClearColor:function(){return a},setClearColor:function(b,y=1){a.set(b),o=y,g(a,o)},getClearAlpha:function(){return o},setClearAlpha:function(b){o=b,g(a,o)},render:m,addToRenderList:x,dispose:p}}function t_(i,e){let t=i.getParameter(i.MAX_VERTEX_ATTRIBS),n={},s=f(null),r=s,a=!1;function o(O,k,Y,L,H){let Q=!1,Z=u(O,L,Y,k);r!==Z&&(r=Z,l(r.object)),Q=d(O,L,Y,H),Q&&m(O,L,Y,H),H!==null&&e.update(H,i.ELEMENT_ARRAY_BUFFER),(Q||a)&&(a=!1,_(O,k,Y,L),H!==null&&i.bindBuffer(i.ELEMENT_ARRAY_BUFFER,e.get(H).buffer))}function c(){return i.createVertexArray()}function l(O){return i.bindVertexArray(O)}function h(O){return i.deleteVertexArray(O)}function u(O,k,Y,L){let H=L.wireframe===!0,Q=n[k.id];Q===void 0&&(Q={},n[k.id]=Q);let Z=O.isInstancedMesh===!0?O.id:0,ye=Q[Z];ye===void 0&&(ye={},Q[Z]=ye);let q=ye[Y.id];q===void 0&&(q={},ye[Y.id]=q);let ae=q[H];return ae===void 0&&(ae=f(c()),q[H]=ae),ae}function f(O){let k=[],Y=[],L=[];for(let H=0;H<t;H++)k[H]=0,Y[H]=0,L[H]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:k,enabledAttributes:Y,attributeDivisors:L,object:O,attributes:{},index:null}}function d(O,k,Y,L){let H=r.attributes,Q=k.attributes,Z=0,ye=Y.getAttributes();for(let q in ye)if(ye[q].location>=0){let be=H[q],He=Q[q];if(He===void 0&&(q==="instanceMatrix"&&O.instanceMatrix&&(He=O.instanceMatrix),q==="instanceColor"&&O.instanceColor&&(He=O.instanceColor)),be===void 0||be.attribute!==He||He&&be.data!==He.data)return!0;Z++}return r.attributesNum!==Z||r.index!==L}function m(O,k,Y,L){let H={},Q=k.attributes,Z=0,ye=Y.getAttributes();for(let q in ye)if(ye[q].location>=0){let be=Q[q];be===void 0&&(q==="instanceMatrix"&&O.instanceMatrix&&(be=O.instanceMatrix),q==="instanceColor"&&O.instanceColor&&(be=O.instanceColor));let He={};He.attribute=be,be&&be.data&&(He.data=be.data),H[q]=He,Z++}r.attributes=H,r.attributesNum=Z,r.index=L}function x(){let O=r.newAttributes;for(let k=0,Y=O.length;k<Y;k++)O[k]=0}function g(O){p(O,0)}function p(O,k){let Y=r.newAttributes,L=r.enabledAttributes,H=r.attributeDivisors;Y[O]=1,L[O]===0&&(i.enableVertexAttribArray(O),L[O]=1),H[O]!==k&&(i.vertexAttribDivisor(O,k),H[O]=k)}function b(){let O=r.newAttributes,k=r.enabledAttributes;for(let Y=0,L=k.length;Y<L;Y++)k[Y]!==O[Y]&&(i.disableVertexAttribArray(Y),k[Y]=0)}function y(O,k,Y,L,H,Q,Z){Z===!0?i.vertexAttribIPointer(O,k,Y,H,Q):i.vertexAttribPointer(O,k,Y,L,H,Q)}function _(O,k,Y,L){x();let H=L.attributes,Q=Y.getAttributes(),Z=k.defaultAttributeValues;for(let ye in Q){let q=Q[ye];if(q.location>=0){let ae=H[ye];if(ae===void 0&&(ye==="instanceMatrix"&&O.instanceMatrix&&(ae=O.instanceMatrix),ye==="instanceColor"&&O.instanceColor&&(ae=O.instanceColor)),ae!==void 0){let be=ae.normalized,He=ae.itemSize,et=e.get(ae);if(et===void 0)continue;let te=et.buffer,Ae=et.type,ve=et.bytesPerElement,Ye=Ae===i.INT||Ae===i.UNSIGNED_INT||ae.gpuType===zh;if(ae.isInterleavedBufferAttribute){let N=ae.data,K=N.isInterleavedBuffer===!0?N.stride:N.itemSize,ce=ae.offset;if(N.isInstancedInterleavedBuffer||N.isInstancedBufferAttribute){for(let he=0;he<q.locationSize;he++)p(q.location+he,N.meshPerAttribute);O.isInstancedMesh!==!0&&L._maxInstanceCount===void 0&&(L._maxInstanceCount=N.meshPerAttribute*N.count)}else for(let he=0;he<q.locationSize;he++)g(q.location+he);i.bindBuffer(i.ARRAY_BUFFER,te);for(let he=0;he<q.locationSize;he++)y(q.location+he,He/q.locationSize,Ae,be,K*ve,(ce+He/q.locationSize*he)*ve,Ye)}else{if(ae.isInstancedBufferAttribute){for(let N=0;N<q.locationSize;N++)p(q.location+N,ae.meshPerAttribute);O.isInstancedMesh!==!0&&L._maxInstanceCount===void 0&&(L._maxInstanceCount=ae.meshPerAttribute*ae.count)}else for(let N=0;N<q.locationSize;N++)g(q.location+N);i.bindBuffer(i.ARRAY_BUFFER,te);for(let N=0;N<q.locationSize;N++)y(q.location+N,He/q.locationSize,Ae,be,He*ve,He/q.locationSize*N*ve,Ye)}}else if(Z!==void 0){let be=Z[ye];if(be!==void 0)switch(be.length){case 2:i.vertexAttrib2fv(q.location,be);break;case 3:i.vertexAttrib3fv(q.location,be);break;case 4:i.vertexAttrib4fv(q.location,be);break;default:i.vertexAttrib1fv(q.location,be)}}}}b()}function S(){F();for(let O in n){let k=n[O];for(let Y in k){let L=k[Y];for(let H in L){let Q=L[H];for(let Z in Q)h(Q[Z].object),delete Q[Z];delete L[H]}}delete n[O]}}function T(O){if(n[O.id]===void 0)return;let k=n[O.id];for(let Y in k){let L=k[Y];for(let H in L){let Q=L[H];for(let Z in Q)h(Q[Z].object),delete Q[Z];delete L[H]}}delete n[O.id]}function v(O){for(let k in n){let Y=n[k];for(let L in Y){let H=Y[L];if(H[O.id]===void 0)continue;let Q=H[O.id];for(let Z in Q)h(Q[Z].object),delete Q[Z];delete H[O.id]}}}function w(O){for(let k in n){let Y=n[k],L=O.isInstancedMesh===!0?O.id:0,H=Y[L];if(H!==void 0){for(let Q in H){let Z=H[Q];for(let ye in Z)h(Z[ye].object),delete Z[ye];delete H[Q]}delete Y[L],Object.keys(Y).length===0&&delete n[k]}}}function F(){P(),a=!0,r!==s&&(r=s,l(r.object))}function P(){s.geometry=null,s.program=null,s.wireframe=!1}return{setup:o,reset:F,resetDefaultState:P,dispose:S,releaseStatesOfGeometry:T,releaseStatesOfObject:w,releaseStatesOfProgram:v,initAttributes:x,enableAttribute:g,disableUnusedAttributes:b}}function n_(i,e,t){let n;function s(c){n=c}function r(c,l){i.drawArrays(n,c,l),t.update(l,n,1)}function a(c,l,h){h!==0&&(i.drawArraysInstanced(n,c,l,h),t.update(l,n,h))}function o(c,l,h){if(h===0)return;e.get("WEBGL_multi_draw").multiDrawArraysWEBGL(n,c,0,l,0,h);let f=0;for(let d=0;d<h;d++)f+=l[d];t.update(f,n,1)}this.setMode=s,this.render=r,this.renderInstances=a,this.renderMultiDraw=o}function i_(i,e,t,n){let s;function r(){if(s!==void 0)return s;if(e.has("EXT_texture_filter_anisotropic")===!0){let v=e.get("EXT_texture_filter_anisotropic");s=i.getParameter(v.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else s=0;return s}function a(v){return!(v!==bn&&n.convert(v)!==i.getParameter(i.IMPLEMENTATION_COLOR_READ_FORMAT))}function o(v){let w=v===hi&&(e.has("EXT_color_buffer_half_float")||e.has("EXT_color_buffer_float"));return!(v!==li&&v!==Wi&&!w&&n.convert(v)!==i.getParameter(i.IMPLEMENTATION_COLOR_READ_TYPE))}function c(v){if(v==="highp"){if(i.getShaderPrecisionFormat(i.VERTEX_SHADER,i.HIGH_FLOAT).precision>0&&i.getShaderPrecisionFormat(i.FRAGMENT_SHADER,i.HIGH_FLOAT).precision>0)return"highp";v="mediump"}return v==="mediump"&&i.getShaderPrecisionFormat(i.VERTEX_SHADER,i.MEDIUM_FLOAT).precision>0&&i.getShaderPrecisionFormat(i.FRAGMENT_SHADER,i.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}let l=t.precision!==void 0?t.precision:"highp",h=c(l);h!==l&&(dt("WebGLRenderer:",l,"not supported, using",h,"instead."),l=h);let u=t.reversedDepthBuffer===!0&&e.has("EXT_clip_control"),f=t.logarithmicDepthBuffer===!0&&u===!1;t.reversedDepthBuffer===!0&&u===!1&&dt("WebGLRenderer: Unable to use reversed depth buffer due to missing EXT_clip_control extension. Fallback to default depth buffer."),t.logarithmicDepthBuffer===!0&&u===!0&&dt("WebGLRenderer: Logarithmic depth buffer is ignored when reversed depth buffer is enabled.");let d=i.getParameter(i.MAX_TEXTURE_IMAGE_UNITS),m=i.getParameter(i.MAX_VERTEX_TEXTURE_IMAGE_UNITS),x=i.getParameter(i.MAX_TEXTURE_SIZE),g=i.getParameter(i.MAX_CUBE_MAP_TEXTURE_SIZE),p=i.getParameter(i.MAX_VERTEX_ATTRIBS),b=i.getParameter(i.MAX_VERTEX_UNIFORM_VECTORS),y=i.getParameter(i.MAX_VARYING_VECTORS),_=i.getParameter(i.MAX_FRAGMENT_UNIFORM_VECTORS),S=i.getParameter(i.MAX_SAMPLES),T=i.getParameter(i.SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:r,getMaxPrecision:c,textureFormatReadable:a,textureTypeReadable:o,precision:l,logarithmicDepthBuffer:f,reversedDepthBuffer:u,maxTextures:d,maxVertexTextures:m,maxTextureSize:x,maxCubemapSize:g,maxAttributes:p,maxVertexUniforms:b,maxVaryings:y,maxFragmentUniforms:_,maxSamples:S,samples:T}}function s_(i){let e=this,t=null,n=0,s=!1,r=!1,a=new Gi,o=new Mt,c={value:null,needsUpdate:!1};this.uniform=c,this.numPlanes=0,this.numIntersection=0,this.init=function(u,f){let d=u.length!==0||f||n!==0||s;return s=f,n=u.length,d},this.beginShadows=function(){r=!0,h(null)},this.endShadows=function(){r=!1},this.setGlobalState=function(u,f){t=h(u,f,0)},this.setState=function(u,f,d){let m=u.clippingPlanes,x=u.clipIntersection,g=u.clipShadows,p=i.get(u);if(!s||m===null||m.length===0||r&&!g)r?h(null):l();else{let b=r?0:n,y=b*4,_=p.clippingState||null;c.value=_,_=h(m,f,y,d);for(let S=0;S!==y;++S)_[S]=t[S];p.clippingState=_,this.numIntersection=x?this.numPlanes:0,this.numPlanes+=b}};function l(){c.value!==t&&(c.value=t,c.needsUpdate=n>0),e.numPlanes=n,e.numIntersection=0}function h(u,f,d,m){let x=u!==null?u.length:0,g=null;if(x!==0){if(g=c.value,m!==!0||g===null){let p=d+x*4,b=f.matrixWorldInverse;o.getNormalMatrix(b),(g===null||g.length<p)&&(g=new Float32Array(p));for(let y=0,_=d;y!==x;++y,_+=4)a.copy(u[y]).applyMatrix4(b,o),a.normal.toArray(g,_),g[_+3]=a.constant}c.value=g,c.needsUpdate=!0}return e.numPlanes=x,e.numIntersection=0,g}}var il=class extends rn{constructor(e=1,t={}){super(e,e,t),this.isWebGLCubeRenderTarget=!0;let n={width:e,height:e,depth:1},s=[n,n,n,n,n,n];this.texture=new Oc(s),this._setTextureOptions(t),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(e,t){this.texture.type=t.type,this.texture.colorSpace=t.colorSpace,this.texture.generateMipmaps=t.generateMipmaps,this.texture.minFilter=t.minFilter,this.texture.magFilter=t.magFilter;let n={uniforms:{tEquirect:{value:null}},vertexShader:`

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
			`},s=new Qi(5,5,5),r=new on({name:"CubemapFromEquirect",uniforms:Ia(n.uniforms),vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,side:ti,blending:Ta});r.uniforms.tEquirect.value=t;let a=new kt(s,r),o=t.minFilter;return t.minFilter===kn&&(t.minFilter=Bt),new Ho(1,10,this).update(e,a),t.minFilter=o,a.geometry.dispose(),a.material.dispose(),this}clear(e,t=!0,n=!0,s=!0){let r=e.getRenderTarget();for(let a=0;a<6;a++)e.setRenderTarget(this,a),e.clear(t,n,s);e.setRenderTarget(r)}},Um=256,r_=3,a_=20,rg=256,ag=16,o_=3,c_=new U,l_=new at,Zo=class i{constructor(e){this._renderer=e,this._cubeSize=0,this._sourceTarget=null,this._cubeCamera=new Ho(1,10,null),this._boxMesh=new kt(new Qi(5,5,5),null),this._cubemapMaterial=null,this._equirectMaterial=null,this._blurMaterial=null,this._ggxMaterial=null,this._integrationMaterial=null}fromScene(e,t=0,n=.1,s=100,r={}){let{size:a=256,position:o=c_}=r,c=this._renderer;this._setSize(a);let l=this._allocateTarget(),h=this._getSourceTarget(!0);t>0&&(h.texture.mipmapsAutoUpdate=!1);let u=c.autoClear,f=c.autoClearColor,d=c.autoClearDepth,m=c.autoClearStencil,x=e.background;c.autoClear=!0,c.autoClearColor=!0,c.autoClearDepth=!0,c.autoClearStencil=!0,x===null&&(e.background=c.getClearColor(l_));let g=new Ho(n,s,h);return g.position.copy(o),g.update(c,e),c.autoClear=u,c.autoClearColor=f,c.autoClearDepth=d,c.autoClearStencil=m,e.background=x,t>0&&(h.texture.mipmapsAutoUpdate=!0,this._blur(l,t)),this._applyPMREM(l),l}fromEquirectangular(e,t=null){return this._fromTexture(e,t)}fromCubemap(e,t=null){return this._fromTexture(e,t)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=km(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=Bm(),this._compileMaterial(this._equirectMaterial))}dispose(){this._sourceTarget!==null&&this._sourceTarget.dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose(),this._blurMaterial!==null&&this._blurMaterial.dispose(),this._ggxMaterial!==null&&this._ggxMaterial.dispose(),this._integrationMaterial!==null&&this._integrationMaterial.dispose(),this._boxMesh.geometry.dispose()}static lodToRoughness(e,t){return t>0?1-Math.sqrt(1-e/t):0}_setSize(e){this._cubeSize=Math.max(Um,bd(e))}_fromTexture(e,t){e.mapping===Ra||e.mapping===Wo?this._setSize(e.image.length===0?Um:e.image[0].width||e.image[0].image.width):this._setSize(e.image.width/4);let n=t||this._allocateTarget();return this._textureToCubemap(e),this._applyPMREM(n),n}_allocateTarget(){let e=this._cubeSize,t=Om(e,!1,!1),n=Math.log2(e)-r_;for(let s=0;s<=n;s++)t.texture.mipmaps.push({width:e>>s,height:e>>s});return t.texture.name="PMREM",t.texture.isPMREMTexture=!0,t}_getSourceTarget(e=!1){let t=this._cubeSize,n=this._sourceTarget;return(n===null||n.width!==t||e&&n.depthBuffer===!1)&&(n!==null&&n.dispose(),this._sourceTarget=Om(t,!0,e)),this._sourceTarget}_compileMaterial(e){this._boxMesh.material=e,this._renderer.compile(this._boxMesh,this._cubeCamera.children[0])}_renderCube(e,t,n){let s=this._boxMesh,r=this._cubeCamera;s.material=n,r.renderTarget=e,r.activeMipmapLevel=t;let a=e.width>>t;e.viewport.set(0,0,a,a),r.update(this._renderer,s),e.viewport.set(0,0,e.width,e.height)}_textureToCubemap(e){let t;e.mapping===Ra||e.mapping===Wo?(this._cubemapMaterial===null&&(this._cubemapMaterial=km()),t=this._cubemapMaterial,t.uniforms.flipEnvMap.value=e.isRenderTargetTexture===!1?-1:1):(this._equirectMaterial===null&&(this._equirectMaterial=Bm()),t=this._equirectMaterial),t.uniforms.envMap.value=e,this._renderCube(this._getSourceTarget(),0,t)}_applyPMREM(e){this._ggxMaterial===null&&(this._ggxMaterial=h_(),this._integrationMaterial=u_());let t=this._cubeSize,n=e.texture.mipmaps.length-1,s=this._ggxMaterial.uniforms;s.envMap.value=this._sourceTarget.texture;let r=this._integrationMaterial.uniforms;r.envMap.value=this._sourceTarget.texture,r.sourceLod.value=Math.log2(t/ag);for(let a=0;a<=n;a++){let o=i.lodToRoughness(a,n);if(a>n-o_)r.roughness.value=o,this._renderCube(e,a,this._integrationMaterial);else{let c=o>0?Math.log2(t)+.5*Math.log2(6/(rg*Math.pow(o,4)))+.5:0;s.roughness.value=o,s.lodBias.value=c,this._renderCube(e,a,this._ggxMaterial)}}}_blur(e,t){this._blurMaterial===null&&(this._blurMaterial=f_());let n=this._blurMaterial,s=n.uniforms,r=this._sourceTarget;s.sigma.value=Math.min(t,Math.PI)/Math.SQRT2,s.envMap.value=r.texture,this._renderCube(e,0,n),s.envMap.value=e.texture,this._renderCube(r,0,n)}};function Om(i,e,t){return new il(i,{minFilter:kn,generateMipmaps:e,type:hi,colorSpace:Qn,depthBuffer:t})}function sl(i,e,t){return new on({name:i,uniforms:e,vertexShader:Rt.cube_vert,fragmentShader:t,side:ti,blending:Ta,depthTest:!1,depthWrite:!1})}function h_(){return sl("PMREMGGXConvolution",{envMap:{value:null},roughness:{value:0},lodBias:{value:0}},`

		#define GGX_SAMPLES ${rg}u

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
	`)}function u_(){return sl("PMREMGGXIntegration",{envMap:{value:null},roughness:{value:0},sourceLod:{value:0},sourceSize:{value:ag}},`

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
	`)}function f_(){return sl("PMREMSphericalGaussianBlur",{envMap:{value:null},sigma:{value:0}},`

		#define SAMPLES ${a_}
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
	`)}function Bm(){return sl("PMREMEquirectangularToCubemap",{envMap:{value:null}},`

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
	`)}function km(){return sl("PMREMCubemapToCubemap",{envMap:{value:null},flipEnvMap:{value:-1}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float flipEnvMap;

		void main() {

			gl_FragColor = vec4( textureCube( envMap, vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ) ).rgb, 1.0 );

		}
	`)}function d_(i){let e=new WeakMap,t=new WeakMap,n=null;function s(f,d=!1){return f==null?null:d?a(f):r(f)}function r(f){if(f&&f.isTexture){let d=f.mapping;if(d===Oh||d===Bh)if(e.has(f)){let m=e.get(f).texture;return o(m,f.mapping)}else{let m=f.image;if(m&&m.height>0){let x=new il(m.height);return x.fromEquirectangularTexture(i,f),e.set(f,x),f.addEventListener("dispose",l),o(x.texture,f.mapping)}else return null}}return f}function a(f){if(f&&f.isTexture&&f.isPMREMTexture!==!0){let d=f.mapping,m=d===Oh||d===Bh,x=d===Ra||d===Wo;if(m||x){let g=t.get(f),p=g!==void 0?g.texture.pmremVersion:0;if(f.isRenderTargetTexture&&f.pmremVersion!==p)return n===null&&(n=new Zo(i)),g=m?n.fromEquirectangular(f,g):n.fromCubemap(f,g),g.texture.pmremVersion=f.pmremVersion,t.set(f,g),g.texture;if(g!==void 0)return g.texture;{let b=f.image;return m&&b&&b.height>0||x&&b&&c(b)?(n===null&&(n=new Zo(i)),g=m?n.fromEquirectangular(f):n.fromCubemap(f),g.texture.pmremVersion=f.pmremVersion,t.set(f,g),f.addEventListener("dispose",h),g.texture):null}}}return f}function o(f,d){return d===Oh?f.mapping=Ra:d===Bh&&(f.mapping=Wo),f}function c(f){let d=0,m=6;for(let x=0;x<m;x++)f[x]!==void 0&&d++;return d===m}function l(f){let d=f.target;d.removeEventListener("dispose",l);let m=e.get(d);m!==void 0&&(e.delete(d),m.dispose())}function h(f){let d=f.target;d.removeEventListener("dispose",h);let m=t.get(d);m!==void 0&&(t.delete(d),m.dispose())}function u(){e=new WeakMap,t=new WeakMap,n!==null&&(n.dispose(),n=null)}return{get:s,dispose:u}}function p_(i){let e={};function t(n){if(e[n]!==void 0)return e[n];let s=i.getExtension(n);return e[n]=s,s}return{has:function(n){return t(n)!==null},init:function(){t("EXT_color_buffer_float"),t("WEBGL_clip_cull_distance"),t("OES_texture_float_linear"),t("EXT_color_buffer_half_float"),t("WEBGL_multisampled_render_to_texture"),t("WEBGL_render_shared_exponent")},get:function(n){let s=t(n);return s===null&&pa("WebGLRenderer: "+n+" extension not supported."),s}}}function m_(i,e,t,n){let s={},r=new WeakMap,a=new FinalizationRegistry(m=>delete s[m]);function o(m){c(m.target)}function c(m){m.index!==null&&e.remove(m.index);for(let g in m.attributes)e.remove(m.attributes[g]);m.removeEventListener("dispose",o),delete s[m.id],a.unregister(m);let x=r.get(m);x&&(e.remove(x),r.delete(m)),n.releaseStatesOfGeometry(m),m.isInstancedBufferGeometry===!0&&delete m._maxInstanceCount,t.memory.geometries--}function l(m,x){return s[x.id]!==void 0||(x.addEventListener("dispose",o),s[x.id]=new WeakRef(x),a.register(x,x.id,x),t.memory.geometries++),x}function h(m){let x=m.attributes;for(let g in x)e.update(x[g],i.ARRAY_BUFFER)}function u(m){let x=m.index,g=m.attributes.position,p=0;if(g===void 0)return;let b=x!==null?x.array.length:g.array.length/3-1,y=g.count>=65535?ar:rr,_=new y(Math.ceil(b/3)*6,1),S=_.array;if(x!==null){let v=x.array;p=x.version;for(let w=0,F=0;w<b;w+=3){let P=v[w+0],O=v[w+1],k=v[w+2];S[F++]=P,S[F++]=O,S[F++]=O,S[F++]=k,S[F++]=k,S[F++]=P}}else{p=g.version;for(let v=0,w=0;v<b;v+=3){let F=v+0,P=v+1,O=v+2;S[w++]=F,S[w++]=P,S[w++]=P,S[w++]=O,S[w++]=O,S[w++]=F}}_.version=p;let T=r.get(m);T&&e.remove(T),r.set(m,_)}function f(m){let x=r.get(m);if(x){let g=m.index;g!==null&&x.version<g.version&&u(m)}else u(m);return r.get(m)}function d(){for(let m in s){let x=s[m].deref();x!==void 0&&c(x)}}return{get:l,update:h,getWireframeAttribute:f,dispose:d}}function g_(i,e,t){let n;function s(u){n=u}let r,a;function o(u){r=u.type,a=u.bytesPerElement}function c(u,f){i.drawElements(n,f,r,u*a),t.update(f,n,1)}function l(u,f,d){d!==0&&(i.drawElementsInstanced(n,f,r,u*a,d),t.update(f,n,d))}function h(u,f,d){if(d===0)return;e.get("WEBGL_multi_draw").multiDrawElementsWEBGL(n,f,0,r,u,0,d);let x=0;for(let g=0;g<d;g++)x+=f[g];t.update(x,n,1)}this.setMode=s,this.setIndex=o,this.render=c,this.renderInstances=l,this.renderMultiDraw=h}function b_(i){let e={geometries:0,textures:0},t={frame:0,calls:0,triangles:0,points:0,lines:0};function n(r,a,o){switch(t.calls++,a){case i.TRIANGLES:t.triangles+=o*(r/3);break;case i.LINES:t.lines+=o*(r/2);break;case i.LINE_STRIP:t.lines+=o*(r-1);break;case i.LINE_LOOP:t.lines+=o*r;break;case i.POINTS:t.points+=o*r;break;default:wt("WebGLInfo: Unknown draw mode:",a);break}}function s(){t.calls=0,t.triangles=0,t.points=0,t.lines=0}return{memory:e,render:t,programs:null,autoReset:!0,reset:s,update:n}}function x_(i,e,t){let n=new WeakMap,s=new Pt;function r(a,o,c){let l=a.morphTargetInfluences,h=o.morphAttributes.position||o.morphAttributes.normal||o.morphAttributes.color,u=h!==void 0?h.length:0,f=n.get(o);if(f===void 0||f.count!==u){let F=function(){v.dispose(),n.delete(o),o.removeEventListener("dispose",F)};f!==void 0&&f.texture.dispose();let d=o.morphAttributes.position!==void 0,m=o.morphAttributes.normal!==void 0,x=o.morphAttributes.color!==void 0,g=o.morphAttributes.position||[],p=o.morphAttributes.normal||[],b=o.morphAttributes.color||[],y=0;d===!0&&(y=1),m===!0&&(y=2),x===!0&&(y=3);let _=o.attributes.position.count*y,S=1;_>e.maxTextureSize&&(S=Math.ceil(_/e.maxTextureSize),_=e.maxTextureSize);let T=new Float32Array(_*S*4*u),v=new xa(T,_,S,u);v.type=Wi,v.needsUpdate=!0;let w=y*4;for(let P=0;P<u;P++){let O=g[P],k=p[P],Y=b[P],L=_*S*4*P;for(let H=0;H<O.count;H++){let Q=H*w;d===!0&&(s.fromBufferAttribute(O,H),T[L+Q+0]=s.x,T[L+Q+1]=s.y,T[L+Q+2]=s.z,T[L+Q+3]=0),m===!0&&(s.fromBufferAttribute(k,H),T[L+Q+4]=s.x,T[L+Q+5]=s.y,T[L+Q+6]=s.z,T[L+Q+7]=0),x===!0&&(s.fromBufferAttribute(Y,H),T[L+Q+8]=s.x,T[L+Q+9]=s.y,T[L+Q+10]=s.z,T[L+Q+11]=Y.itemSize===4?s.w:1)}}f={count:u,texture:v,size:new ut(_,S)},n.set(o,f),o.addEventListener("dispose",F)}if(a.isInstancedMesh===!0&&a.morphTexture!==null)c.getUniforms().setValue(i,"morphTexture",a.morphTexture,t);else{let d=0;for(let x=0;x<l.length;x++)d+=l[x];let m=o.morphTargetsRelative?1:1-d;c.getUniforms().setValue(i,"morphTargetBaseInfluence",m),c.getUniforms().setValue(i,"morphTargetInfluences",l)}c.getUniforms().setValue(i,"morphTargetsTexture",f.texture,t),c.getUniforms().setValue(i,"morphTargetsTextureSize",f.size)}return{update:r}}function v_(i,e,t,n,s){let r=new WeakMap;function a(l){let h=s.render.frame,u=l.geometry,f=e.get(l,u);if(r.get(f)!==h&&(e.update(f),r.set(f,h)),l.isInstancedMesh&&(l.hasEventListener("dispose",c)===!1&&l.addEventListener("dispose",c),r.get(l)!==h&&(t.update(l.instanceMatrix,i.ARRAY_BUFFER),l.instanceColor!==null&&t.update(l.instanceColor,i.ARRAY_BUFFER),r.set(l,h))),l.isSkinnedMesh){let d=l.skeleton;r.get(d)!==h&&(d.update(),r.set(d,h))}return f}function o(){r=new WeakMap}function c(l){let h=l.target;h.removeEventListener("dispose",c),n.releaseStatesOfObject(h),t.remove(h.instanceMatrix),h.instanceColor!==null&&t.remove(h.instanceColor)}return{update:a,dispose:o}}var __={[Zf]:"LINEAR_TONE_MAPPING",[$f]:"REINHARD_TONE_MAPPING",[Qf]:"CINEON_TONE_MAPPING",[ed]:"ACES_FILMIC_TONE_MAPPING",[nd]:"AGX_TONE_MAPPING",[id]:"NEUTRAL_TONE_MAPPING",[td]:"CUSTOM_TONE_MAPPING"};function y_(i,e,t,n,s,r){let a=new rn(e,t,{type:i,depthBuffer:s,stencilBuffer:r,samples:n?4:0,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,resolveDepthBuffer:!1,resolveStencilBuffer:!1}),o=null,c=null,l=null,h=new Jt;h.setAttribute("position",new Ot([-1,3,0,-1,-1,0,3,-1,0],3)),h.setAttribute("uv",new Ot([0,2,0,0,2,0],2));let u=new Ah({uniforms:{tDiffuse:{value:null}},vertexShader:`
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
			}`,depthTest:!1,depthWrite:!1}),f=new kt(h,u),d=new wi(-1,1,1,-1,0,1),m=null,x=null,g=!1,p,b=null,y=[],_=!1;this.setSize=function(S,T){a.setSize(S,T),o!==null&&o.setSize(S,T),c!==null&&c.setSize(S,T);for(let v=0;v<y.length;v++){let w=y[v];w.setSize&&w.setSize(S,T)}},this.setEffects=function(S){y=S,_=y.length>0&&y[0].isRenderPass===!0;let T=a.width,v=a.height;y.length>0&&o===null&&(o=new rn(T,v,{type:hi,depthBuffer:!1,stencilBuffer:!1}),c=new rn(T,v,{type:hi,depthBuffer:!1,stencilBuffer:!1}));let w=s===!0&&y.some(F=>F.needsDepthTexture===!0);w!==(a.depthTexture!==null)&&(w===!0&&l===null&&(l=new Pi(T,v),r===!0&&(l.format=dr,l.type=Pa)),a.dispose(),a.depthTexture=w?l:null,a.resolveDepthBuffer=w,a.storeMultisampledDepthBuffer=w);for(let F=0;F<y.length;F++){let P=y[F];P.setSize&&P.setSize(T,v),w&&P.needsDepthTexture===!0&&P.setDepthTexture&&P.setDepthTexture(l)}},this.begin=function(S,T){if(g||S.toneMapping===es&&y.length===0)return!1;if(b=T,T!==null){let v=T.width,w=T.height;(a.width!==v||a.height!==w)&&this.setSize(v,w)}return _===!1&&S.setRenderTarget(a),p=S.toneMapping,S.toneMapping=es,!0},this.hasRenderPass=function(){return _},this.end=function(S,T){S.toneMapping=p,g=!0;let v=a,w=o;for(let F=0;F<y.length;F++){let P=y[F];P.enabled!==!1&&(P.render(S,w,v,T),P.needsSwap!==!1&&(v=w,w=w===o?c:o))}if(m!==S.outputColorSpace||x!==S.toneMapping){m=S.outputColorSpace,x=S.toneMapping,u.defines={},It.getTransfer(m)===Yt&&(u.defines.SRGB_TRANSFER="");let F=__[x];F&&(u.defines[F]=""),u.needsUpdate=!0}u.uniforms.tDiffuse.value=v.texture,S.setRenderTarget(b),S.render(f,d),b=null,g=!1},this.isCompositing=function(){return g},this.dispose=function(){a.dispose(),o!==null&&o.dispose(),c!==null&&c.dispose(),h.dispose(),u.dispose()}}var og=new Xn,cg=new Pi(1,1),lg=new Bc(1),hg=new xa,ug=new Br,fg=new Oc,zm=[],Hm=[],Gm=new Float32Array(16),Vm=new Float32Array(9),Wm=new Float32Array(4);function $o(i,e,t){let n=i[0];if(n<=0||n>0)return i;let s=e*t,r=zm[s];if(r===void 0&&(r=new Float32Array(s),zm[s]=r),e!==0){n.toArray(r,0);for(let a=1,o=0;a!==e;++a)o+=t,i[a].toArray(r,o)}return r}function Kn(i,e){if(i.length!==e.length)return!1;for(let t=0,n=i.length;t<n;t++)if(i[t]!==e[t])return!1;return!0}function Yn(i,e){for(let t=0,n=e.length;t<n;t++)i[t]=e[t]}function Ru(i,e){let t=Hm[e];t===void 0&&(t=new Int32Array(e),Hm[e]=t);for(let n=0;n!==e;++n)t[n]=i.allocateTextureUnit();return t}function M_(i,e){let t=this.cache;t[0]!==e&&(i.uniform1f(this.addr,e),t[0]=e)}function S_(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(i.uniform2f(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(Kn(t,e))return;i.uniform2fv(this.addr,e),Yn(t,e)}}function w_(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(i.uniform3f(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else if(e.r!==void 0)(t[0]!==e.r||t[1]!==e.g||t[2]!==e.b)&&(i.uniform3f(this.addr,e.r,e.g,e.b),t[0]=e.r,t[1]=e.g,t[2]=e.b);else{if(Kn(t,e))return;i.uniform3fv(this.addr,e),Yn(t,e)}}function E_(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(i.uniform4f(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(Kn(t,e))return;i.uniform4fv(this.addr,e),Yn(t,e)}}function T_(i,e){let t=this.cache,n=e.elements;if(n===void 0){if(Kn(t,e))return;i.uniformMatrix2fv(this.addr,!1,e),Yn(t,e)}else{if(Kn(t,n))return;Wm.set(n),i.uniformMatrix2fv(this.addr,!1,Wm),Yn(t,n)}}function A_(i,e){let t=this.cache,n=e.elements;if(n===void 0){if(Kn(t,e))return;i.uniformMatrix3fv(this.addr,!1,e),Yn(t,e)}else{if(Kn(t,n))return;Vm.set(n),i.uniformMatrix3fv(this.addr,!1,Vm),Yn(t,n)}}function R_(i,e){let t=this.cache,n=e.elements;if(n===void 0){if(Kn(t,e))return;i.uniformMatrix4fv(this.addr,!1,e),Yn(t,e)}else{if(Kn(t,n))return;Gm.set(n),i.uniformMatrix4fv(this.addr,!1,Gm),Yn(t,n)}}function C_(i,e){let t=this.cache;t[0]!==e&&(i.uniform1i(this.addr,e),t[0]=e)}function P_(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(i.uniform2i(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(Kn(t,e))return;i.uniform2iv(this.addr,e),Yn(t,e)}}function I_(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(i.uniform3i(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else{if(Kn(t,e))return;i.uniform3iv(this.addr,e),Yn(t,e)}}function D_(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(i.uniform4i(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(Kn(t,e))return;i.uniform4iv(this.addr,e),Yn(t,e)}}function L_(i,e){let t=this.cache;t[0]!==e&&(i.uniform1ui(this.addr,e),t[0]=e)}function F_(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(i.uniform2ui(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(Kn(t,e))return;i.uniform2uiv(this.addr,e),Yn(t,e)}}function N_(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(i.uniform3ui(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else{if(Kn(t,e))return;i.uniform3uiv(this.addr,e),Yn(t,e)}}function U_(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(i.uniform4ui(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(Kn(t,e))return;i.uniform4uiv(this.addr,e),Yn(t,e)}}function Cu(i){return i.version===0&&(i.compareFunction=dd,i.needsUpdate=!0),i}function O_(i,e,t){let n=this.cache,s=t.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s);let r;this.type===i.SAMPLER_2D_SHADOW?r=Cu(cg):r=og,t.setTexture2D(e||r,s)}function B_(i,e,t){let n=this.cache,s=t.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s),t.setTexture3D(e||ug,s)}function k_(i,e,t){let n=this.cache,s=t.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s);let r;this.type===i.SAMPLER_CUBE_SHADOW?r=Cu(lg):r=fg,t.setTextureCube(e||r,s)}function z_(i,e,t){let n=this.cache,s=t.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s),t.setTexture2DArray(e||hg,s)}function H_(i){switch(i){case 5126:return M_;case 35664:return S_;case 35665:return w_;case 35666:return E_;case 35674:return T_;case 35675:return A_;case 35676:return R_;case 5124:case 35670:return C_;case 35667:case 35671:return P_;case 35668:case 35672:return I_;case 35669:case 35673:return D_;case 5125:return L_;case 36294:return F_;case 36295:return N_;case 36296:return U_;case 35678:case 36198:case 36298:case 36306:case 35682:return O_;case 35679:case 36299:case 36307:return B_;case 35680:case 36300:case 36308:case 36293:return k_;case 36289:case 36303:case 36311:case 36292:return z_}}function G_(i,e){i.uniform1fv(this.addr,e)}function V_(i,e){let t=$o(e,this.size,2);i.uniform2fv(this.addr,t)}function W_(i,e){let t=$o(e,this.size,3);i.uniform3fv(this.addr,t)}function q_(i,e){let t=$o(e,this.size,4);i.uniform4fv(this.addr,t)}function X_(i,e){let t=$o(e,this.size,4);i.uniformMatrix2fv(this.addr,!1,t)}function j_(i,e){let t=$o(e,this.size,9);i.uniformMatrix3fv(this.addr,!1,t)}function K_(i,e){let t=$o(e,this.size,16);i.uniformMatrix4fv(this.addr,!1,t)}function Y_(i,e){i.uniform1iv(this.addr,e)}function J_(i,e){i.uniform2iv(this.addr,e)}function Z_(i,e){i.uniform3iv(this.addr,e)}function $_(i,e){i.uniform4iv(this.addr,e)}function Q_(i,e){i.uniform1uiv(this.addr,e)}function ey(i,e){i.uniform2uiv(this.addr,e)}function ty(i,e){i.uniform3uiv(this.addr,e)}function ny(i,e){i.uniform4uiv(this.addr,e)}function iy(i,e,t){let n=this.cache,s=e.length,r=Ru(t,s);Kn(n,r)||(i.uniform1iv(this.addr,r),Yn(n,r));let a;this.type===i.SAMPLER_2D_SHADOW?a=Cu(cg):a=og;for(let o=0;o!==s;++o)t.setTexture2D(e[o]||a,r[o])}function sy(i,e,t){let n=this.cache,s=e.length,r=Ru(t,s);Kn(n,r)||(i.uniform1iv(this.addr,r),Yn(n,r));for(let a=0;a!==s;++a)t.setTexture3D(e[a]||ug,r[a])}function ry(i,e,t){let n=this.cache,s=e.length,r=Ru(t,s);Kn(n,r)||(i.uniform1iv(this.addr,r),Yn(n,r));let a;this.type===i.SAMPLER_CUBE_SHADOW?a=Cu(lg):a=fg;for(let o=0;o!==s;++o)t.setTextureCube(e[o]||a,r[o])}function ay(i,e,t){let n=this.cache,s=e.length,r=Ru(t,s);Kn(n,r)||(i.uniform1iv(this.addr,r),Yn(n,r));for(let a=0;a!==s;++a)t.setTexture2DArray(e[a]||hg,r[a])}function oy(i){switch(i){case 5126:return G_;case 35664:return V_;case 35665:return W_;case 35666:return q_;case 35674:return X_;case 35675:return j_;case 35676:return K_;case 5124:case 35670:return Y_;case 35667:case 35671:return J_;case 35668:case 35672:return Z_;case 35669:case 35673:return $_;case 5125:return Q_;case 36294:return ey;case 36295:return ty;case 36296:return ny;case 35678:case 36198:case 36298:case 36306:case 35682:return iy;case 35679:case 36299:case 36307:return sy;case 35680:case 36300:case 36308:case 36293:return ry;case 36289:case 36303:case 36311:case 36292:return ay}}var Ad=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.setValue=H_(t.type)}},Rd=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.size=t.size,this.setValue=oy(t.type)}},Cd=class{constructor(e){this.id=e,this.seq=[],this.map={}}setValue(e,t,n){let s=this.seq;for(let r=0,a=s.length;r!==a;++r){let o=s[r];o.setValue(e,t[o.id],n)}}},Ed=/(\w+)(\])?(\[|\.)?/g;function qm(i,e){i.seq.push(e),i.map[e.id]=e}function cy(i,e,t){let n=i.name,s=n.length;for(Ed.lastIndex=0;;){let r=Ed.exec(n),a=Ed.lastIndex,o=r[1],c=r[2]==="]",l=r[3];if(c&&(o=o|0),l===void 0||l==="["&&a+2===s){qm(t,l===void 0?new Ad(o,i,e):new Rd(o,i,e));break}else{let u=t.map[o];u===void 0&&(u=new Cd(o),qm(t,u)),t=u}}}var Jo=class{constructor(e,t){this.seq=[],this.map={};let n=e.getProgramParameter(t,e.ACTIVE_UNIFORMS);for(let a=0;a<n;++a){let o=e.getActiveUniform(t,a),c=e.getUniformLocation(t,o.name);cy(o,c,this)}let s=[],r=[];for(let a of this.seq)a.type===e.SAMPLER_2D_SHADOW||a.type===e.SAMPLER_CUBE_SHADOW||a.type===e.SAMPLER_2D_ARRAY_SHADOW?s.push(a):r.push(a);s.length>0&&(this.seq=s.concat(r))}setValue(e,t,n,s){let r=this.map[t];r!==void 0&&r.setValue(e,n,s)}setOptional(e,t,n){let s=t[n];s!==void 0&&this.setValue(e,n,s)}static upload(e,t,n,s){for(let r=0,a=t.length;r!==a;++r){let o=t[r],c=n[o.id];c.needsUpdate!==!1&&o.setValue(e,c.value,s)}}static seqWithValue(e,t){let n=[];for(let s=0,r=e.length;s!==r;++s){let a=e[s];a.id in t&&n.push(a)}return n}};function Xm(i,e,t){let n=i.createShader(e);return i.shaderSource(n,t),i.compileShader(n),n}var ly=37297,hy=0;function uy(i,e){let t=i.split(`
`),n=[],s=Math.max(e-6,0),r=Math.min(e+6,t.length);for(let a=s;a<r;a++){let o=a+1;n.push(`${o===e?">":" "} ${o}: ${t[a]}`)}return n.join(`
`)}var jm=new Mt;function fy(i){It._getMatrix(jm,It.workingColorSpace,i);let e=`mat3( ${jm.elements.map(t=>t.toFixed(4))} )`;switch(It.getTransfer(i)){case Cc:return[e,"LinearTransferOETF"];case Yt:return[e,"sRGBTransferOETF"];default:return dt("WebGLProgram: Unsupported color space: ",i),[e,"LinearTransferOETF"]}}function Km(i,e,t){let n=i.getShaderParameter(e,i.COMPILE_STATUS),r=(i.getShaderInfoLog(e)||"").trim();if(n&&r==="")return"";let a=/ERROR: 0:(\d+)/.exec(r);if(a){let o=parseInt(a[1]);return t.toUpperCase()+`

`+r+`

`+uy(i.getShaderSource(e),o)}else return r}function dy(i,e){let t=fy(e);return[`vec4 ${i}( vec4 value ) {`,`	return ${t[1]}( vec4( ${t[0]} * value.rgb, value.a ) );`,"}"].join(`
`)}var py={[Zf]:"Linear",[$f]:"Reinhard",[Qf]:"Cineon",[ed]:"ACESFilmic",[nd]:"AgX",[id]:"Neutral",[td]:"Custom"};function my(i,e){let t=py[e];return t===void 0?(dt("WebGLProgram: Unsupported toneMapping:",e),"vec3 "+i+"( vec3 color ) { return LinearToneMapping( color ); }"):"vec3 "+i+"( vec3 color ) { return "+t+"ToneMapping( color ); }"}var Tu=new U;function gy(){It.getLuminanceCoefficients(Tu);let i=Tu.x.toFixed(4),e=Tu.y.toFixed(4),t=Tu.z.toFixed(4);return["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${i}, ${e}, ${t} );`,"	return dot( weights, rgb );","}"].join(`
`)}function by(i){return[i.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",i.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(nl).join(`
`)}function xy(i){let e=[];for(let t in i){let n=i[t];n!==!1&&e.push("#define "+t+" "+n)}return e.join(`
`)}function vy(i,e){let t={},n=i.getProgramParameter(e,i.ACTIVE_ATTRIBUTES);for(let s=0;s<n;s++){let r=i.getActiveAttrib(e,s),a=r.name,o=1;r.type===i.FLOAT_MAT2&&(o=2),r.type===i.FLOAT_MAT3&&(o=3),r.type===i.FLOAT_MAT4&&(o=4),t[a]={type:r.type,location:i.getAttribLocation(e,a),locationSize:o}}return t}function nl(i){return i!==""}function Ym(i,e){let t=e.numSpotLightShadows+e.numSpotLightMaps-e.numSpotLightShadowsWithMaps;return i.replace(/NUM_SUN_LIGHTS/g,e.numSunLights).replace(/NUM_DIR_LIGHTS/g,e.numDirLights).replace(/NUM_SPOT_LIGHTS/g,e.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,e.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,t).replace(/NUM_RECT_AREA_LIGHTS/g,e.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,e.numPointLights).replace(/NUM_HEMI_LIGHTS/g,e.numHemiLights).replace(/NUM_SUN_LIGHT_SHADOWS/g,e.numSunLightShadows).replace(/NUM_DIR_LIGHT_SHADOWS/g,e.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,e.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,e.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,e.numPointLightShadows).replace(/NUM_LIGHT_PROBE_GRIDS/g,e.numLightProbeGrids)}function Jm(i,e){return i.replace(/NUM_CLIPPING_PLANES/g,e.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,e.numClippingPlanes-e.numClipIntersection)}var _y=/^[ \t]*#include +<([\w\d./]+)>/gm;function Pd(i){return i.replace(_y,yy)}function yy(i,e){let t=Rt[e];if(t===void 0)throw new Error("THREE.WebGLProgram: Can not resolve #include <"+e+">");return Pd(t)}var My=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function Zm(i){return i.replace(My,Sy)}function Sy(i,e,t,n){let s="";for(let r=parseInt(e);r<parseInt(t);r++)s+=n.replace(/\[\s*i\s*\]/g,"[ "+r+" ]").replace(/UNROLLED_LOOP_INDEX/g,r);return s}function $m(i){let e=`precision ${i.precision} float;
	precision ${i.precision} int;
	precision ${i.precision} sampler2D;
	precision ${i.precision} samplerCube;
	precision ${i.precision} sampler3D;
	precision ${i.precision} sampler2DArray;
	precision ${i.precision} sampler2DShadow;
	precision ${i.precision} samplerCubeShadow;
	precision ${i.precision} sampler2DArrayShadow;
	precision ${i.precision} isampler2D;
	precision ${i.precision} isampler3D;
	precision ${i.precision} isamplerCube;
	precision ${i.precision} isampler2DArray;
	precision ${i.precision} usampler2D;
	precision ${i.precision} usampler3D;
	precision ${i.precision} usamplerCube;
	precision ${i.precision} usampler2DArray;
	`;return i.precision==="highp"?e+=`
#define HIGH_PRECISION`:i.precision==="mediump"?e+=`
#define MEDIUM_PRECISION`:i.precision==="lowp"&&(e+=`
#define LOW_PRECISION`),e}var wy={[jc]:"SHADOWMAP_TYPE_PCF",[Go]:"SHADOWMAP_TYPE_VSM"};function Ey(i){return wy[i.shadowMapType]||"SHADOWMAP_TYPE_BASIC"}var Ty={[Wo]:"ENVMAP_MODE_REFRACTION"};function Ay(i){return i.envMap===!1?"ENVMAP_MODE_REFLECTION":Ty[i.envMapMode]||"ENVMAP_MODE_REFLECTION"}var Ry={[Jf]:"ENVMAP_BLENDING_MULTIPLY",[mm]:"ENVMAP_BLENDING_MIX",[gm]:"ENVMAP_BLENDING_ADD"};function Cy(i){return i.envMap===!1?"ENVMAP_BLENDING_NONE":Ry[i.combine]||"ENVMAP_BLENDING_NONE"}function Py(i,e,t,n){let s=i.getContext(),r=t.defines,a=t.vertexShader,o=t.fragmentShader,c=Ey(t),l=t.envMapPMREM===!0?"ENVMAP_TYPE_PMREM":"ENVMAP_TYPE_CUBE",h=Ay(t),u=Cy(t),f=by(t),d=xy(r),m=s.createProgram(),x,g,p=t.glslVersion?"#version "+t.glslVersion+`
`:"";t.isRawShaderMaterial?(x=["#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,d].filter(nl).join(`
`),x.length>0&&(x+=`
`),g=["#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,d].filter(nl).join(`
`),g.length>0&&(g+=`
`)):(x=[$m(t),"#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,d,t.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",t.batching?"#define USE_BATCHING":"",t.batchingColor?"#define USE_BATCHING_COLOR":"",t.instancing?"#define USE_INSTANCING":"",t.instancingColor?"#define USE_INSTANCING_COLOR":"",t.instancingMorph?"#define USE_INSTANCING_MORPH":"",t.useFog&&t.fog?"#define USE_FOG":"",t.useFog&&t.fogExp2?"#define FOG_EXP2":"",t.map?"#define USE_MAP":"",t.envMap?"#define USE_ENVMAP":"",t.envMap?"#define "+h:"",t.lightMap?"#define USE_LIGHTMAP":"",t.aoMap?"#define USE_AOMAP":"",t.bumpMap?"#define USE_BUMPMAP":"",t.normalMap?"#define USE_NORMALMAP":"",t.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",t.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",t.displacementMap?"#define USE_DISPLACEMENTMAP":"",t.emissiveMap?"#define USE_EMISSIVEMAP":"",t.anisotropy?"#define USE_ANISOTROPY":"",t.anisotropyMap?"#define USE_ANISOTROPYMAP":"",t.clearcoatMap?"#define USE_CLEARCOATMAP":"",t.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",t.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",t.diffuseRoughnessMap?"#define USE_DIFFUSE_ROUGHNESSMAP":"",t.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",t.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",t.specularMap?"#define USE_SPECULARMAP":"",t.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",t.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",t.roughnessMap?"#define USE_ROUGHNESSMAP":"",t.metalnessMap?"#define USE_METALNESSMAP":"",t.alphaMap?"#define USE_ALPHAMAP":"",t.alphaHash?"#define USE_ALPHAHASH":"",t.transmission?"#define USE_TRANSMISSION":"",t.transmissionMap?"#define USE_TRANSMISSIONMAP":"",t.thicknessMap?"#define USE_THICKNESSMAP":"",t.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",t.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",t.mapUv?"#define MAP_UV "+t.mapUv:"",t.alphaMapUv?"#define ALPHAMAP_UV "+t.alphaMapUv:"",t.lightMapUv?"#define LIGHTMAP_UV "+t.lightMapUv:"",t.aoMapUv?"#define AOMAP_UV "+t.aoMapUv:"",t.emissiveMapUv?"#define EMISSIVEMAP_UV "+t.emissiveMapUv:"",t.bumpMapUv?"#define BUMPMAP_UV "+t.bumpMapUv:"",t.normalMapUv?"#define NORMALMAP_UV "+t.normalMapUv:"",t.displacementMapUv?"#define DISPLACEMENTMAP_UV "+t.displacementMapUv:"",t.metalnessMapUv?"#define METALNESSMAP_UV "+t.metalnessMapUv:"",t.roughnessMapUv?"#define ROUGHNESSMAP_UV "+t.roughnessMapUv:"",t.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+t.anisotropyMapUv:"",t.clearcoatMapUv?"#define CLEARCOATMAP_UV "+t.clearcoatMapUv:"",t.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+t.clearcoatNormalMapUv:"",t.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+t.clearcoatRoughnessMapUv:"",t.diffuseRoughnessMapUv?"#define DIFFUSE_ROUGHNESSMAP_UV "+t.diffuseRoughnessMapUv:"",t.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+t.iridescenceMapUv:"",t.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+t.iridescenceThicknessMapUv:"",t.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+t.sheenColorMapUv:"",t.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+t.sheenRoughnessMapUv:"",t.specularMapUv?"#define SPECULARMAP_UV "+t.specularMapUv:"",t.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+t.specularColorMapUv:"",t.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+t.specularIntensityMapUv:"",t.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+t.transmissionMapUv:"",t.thicknessMapUv?"#define THICKNESSMAP_UV "+t.thicknessMapUv:"",t.vertexTangents&&t.flatShading===!1?"#define USE_TANGENT":"",t.vertexNormals?"#define HAS_NORMAL":"",t.vertexColors?"#define USE_COLOR":"",t.vertexAlphas?"#define USE_COLOR_ALPHA":"",t.vertexUv1s?"#define USE_UV1":"",t.vertexUv2s?"#define USE_UV2":"",t.vertexUv3s?"#define USE_UV3":"",t.pointsUvs?"#define USE_POINTS_UV":"",t.flatShading?"#define FLAT_SHADED":"",t.skinning?"#define USE_SKINNING":"",t.morphTargets?"#define USE_MORPHTARGETS":"",t.morphNormals&&t.flatShading===!1?"#define USE_MORPHNORMALS":"",t.morphColors?"#define USE_MORPHCOLORS":"",t.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+t.morphTextureStride:"",t.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+t.morphTargetsCount:"",t.doubleSided?"#define DOUBLE_SIDED":"",t.flipSided?"#define FLIP_SIDED":"",t.shadowMapEnabled?"#define USE_SHADOWMAP":"",t.shadowMapEnabled?"#define "+c:"",t.sizeAttenuation?"#define USE_SIZEATTENUATION":"",t.numLightProbes>0?"#define USE_LIGHT_PROBES":"",t.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",t.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","	attribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","	attribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","	uniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","	attribute vec2 uv1;","#endif","#ifdef USE_UV2","	attribute vec2 uv2;","#endif","#ifdef USE_UV3","	attribute vec2 uv3;","#endif","#ifdef USE_TANGENT","	attribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","	attribute vec4 color;","#elif defined( USE_COLOR )","	attribute vec3 color;","#endif","#ifdef USE_SKINNING","	attribute vec4 skinIndex;","	attribute vec4 skinWeight;","#endif",`
`].filter(nl).join(`
`),g=[$m(t),"#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,d,t.useFog&&t.fog?"#define USE_FOG":"",t.useFog&&t.fogExp2?"#define FOG_EXP2":"",t.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",t.map?"#define USE_MAP":"",t.matcap?"#define USE_MATCAP":"",t.envMap?"#define USE_ENVMAP":"",t.envMap?"#define "+l:"",t.envMap?"#define "+h:"",t.envMap?"#define "+u:"",t.envMapPMREM?"#define ENVMAP_MAX_LOD "+t.envMapMaxLod+".0":"",t.envMapPMREM?"#define ENVMAP_SIZE "+t.envMapSize+".0":"",t.lightMap?"#define USE_LIGHTMAP":"",t.aoMap?"#define USE_AOMAP":"",t.bumpMap?"#define USE_BUMPMAP":"",t.normalMap?"#define USE_NORMALMAP":"",t.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",t.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",t.packedNormalMap?"#define USE_PACKED_NORMALMAP":"",t.emissiveMap?"#define USE_EMISSIVEMAP":"",t.anisotropy?"#define USE_ANISOTROPY":"",t.anisotropyMap?"#define USE_ANISOTROPYMAP":"",t.clearcoat?"#define USE_CLEARCOAT":"",t.clearcoatMap?"#define USE_CLEARCOATMAP":"",t.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",t.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",t.diffuseRoughness?"#define USE_DIFFUSE_ROUGHNESS":"",t.diffuseRoughnessMap?"#define USE_DIFFUSE_ROUGHNESSMAP":"",t.dispersion?"#define USE_DISPERSION":"",t.retroreflection?"#define USE_RETROREFLECTION":"",t.iridescence?"#define USE_IRIDESCENCE":"",t.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",t.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",t.specularMap?"#define USE_SPECULARMAP":"",t.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",t.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",t.roughnessMap?"#define USE_ROUGHNESSMAP":"",t.metalnessMap?"#define USE_METALNESSMAP":"",t.alphaMap?"#define USE_ALPHAMAP":"",t.alphaTest?"#define USE_ALPHATEST":"",t.alphaHash?"#define USE_ALPHAHASH":"",t.sheen?"#define USE_SHEEN":"",t.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",t.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",t.transmission?"#define USE_TRANSMISSION":"",t.transmissionMap?"#define USE_TRANSMISSIONMAP":"",t.thicknessMap?"#define USE_THICKNESSMAP":"",t.vertexTangents&&t.flatShading===!1?"#define USE_TANGENT":"",t.vertexColors||t.instancingColor?"#define USE_COLOR":"",t.vertexAlphas||t.batchingColor?"#define USE_COLOR_ALPHA":"",t.vertexUv1s?"#define USE_UV1":"",t.vertexUv2s?"#define USE_UV2":"",t.vertexUv3s?"#define USE_UV3":"",t.pointsUvs?"#define USE_POINTS_UV":"",t.gradientMap?"#define USE_GRADIENTMAP":"",t.flatShading?"#define FLAT_SHADED":"",t.doubleSided?"#define DOUBLE_SIDED":"",t.flipSided?"#define FLIP_SIDED":"",t.shadowMapEnabled?"#define USE_SHADOWMAP":"",t.shadowMapEnabled?"#define "+c:"",t.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",t.numLightProbes>0?"#define USE_LIGHT_PROBES":"",t.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",t.decodeVideoTextureEmissive?"#define DECODE_VIDEO_TEXTURE_EMISSIVE":"",t.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",t.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",t.toneMapping!==es?"#define TONE_MAPPING":"",t.toneMapping!==es?Rt.tonemapping_pars_fragment:"",t.toneMapping!==es?my("toneMapping",t.toneMapping):"",t.dithering?"#define DITHERING":"",t.opaque?"#define OPAQUE":"",Rt.colorspace_pars_fragment,dy("linearToOutputTexel",t.outputColorSpace),gy(),t.useDepthPacking?"#define DEPTH_PACKING "+t.depthPacking:"",`
`].filter(nl).join(`
`)),a=Pd(a),a=Ym(a,t),a=Jm(a,t),o=Pd(o),o=Ym(o,t),o=Jm(o,t),a=Zm(a),o=Zm(o),t.isRawShaderMaterial!==!0&&(p=`#version 300 es
`,x=[f,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+x,g=["#define varying in",t.glslVersion===md?"":"layout(location = 0) out highp vec4 pc_fragColor;",t.glslVersion===md?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+g);let b=p+x+a,y=p+g+o,_=Xm(s,s.VERTEX_SHADER,b),S=Xm(s,s.FRAGMENT_SHADER,y);s.attachShader(m,_),s.attachShader(m,S),t.index0AttributeName!==void 0?s.bindAttribLocation(m,0,t.index0AttributeName):t.hasPositionAttribute===!0&&s.bindAttribLocation(m,0,"position"),s.linkProgram(m);function T(P){if(i.debug.checkShaderErrors){let O=s.getProgramInfoLog(m)||"",k=s.getShaderInfoLog(_)||"",Y=s.getShaderInfoLog(S)||"",L=O.trim(),H=k.trim(),Q=Y.trim(),Z=!0,ye=!0;if(s.getProgramParameter(m,s.LINK_STATUS)===!1)if(Z=!1,typeof i.debug.onShaderError=="function")i.debug.onShaderError(s,m,_,S);else{let q=Km(s,_,"vertex"),ae=Km(s,S,"fragment");wt("WebGLProgram: Shader Error "+s.getError()+" - VALIDATE_STATUS "+s.getProgramParameter(m,s.VALIDATE_STATUS)+`

Material Name: `+P.name+`
Material Type: `+P.type+`

Program Info Log: `+L+`
`+q+`
`+ae)}else L!==""?dt("WebGLProgram: Program Info Log:",L):(H===""||Q==="")&&(ye=!1);ye&&(P.diagnostics={runnable:Z,programLog:L,vertexShader:{log:H,prefix:x},fragmentShader:{log:Q,prefix:g}})}s.deleteShader(_),s.deleteShader(S),v=new Jo(s,m),w=vy(s,m)}let v;this.getUniforms=function(){return v===void 0&&T(this),v};let w;this.getAttributes=function(){return w===void 0&&T(this),w};let F=t.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return F===!1&&(F=s.getProgramParameter(m,ly)),F},this.destroy=function(){n.releaseStatesOfProgram(this),s.deleteProgram(m),this.program=void 0},this.type=t.shaderType,this.name=t.shaderName,this.id=hy++,this.cacheKey=e,this.usedTimes=1,this.program=m,this.vertexShader=_,this.fragmentShader=S,this}var Iy=0,Id=class{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(e,t,n){let s=this._getShaderCacheForMaterial(e);return s.has(t)===!1&&(s.add(t),t.usedTimes++),s.has(n)===!1&&(s.add(n),n.usedTimes++),this}remove(e){let t=this.materialCache.get(e);for(let n of t)n.usedTimes--,n.usedTimes===0&&this.shaderCache.delete(n.code);return this.materialCache.delete(e),this}getVertexShaderStage(e){return this._getShaderStage(e.vertexShader)}getFragmentShaderStage(e){return this._getShaderStage(e.fragmentShader)}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(e){let t=this.materialCache,n=t.get(e);return n===void 0&&(n=new Set,t.set(e,n)),n}_getShaderStage(e){let t=this.shaderCache,n=t.get(e);return n===void 0&&(n=new Dd(e),t.set(e,n)),n}},Dd=class{constructor(e){this.id=Iy++,this.code=e,this.usedTimes=0}};function Dy(i){return i===Gr||i===$c||i===Qc}function Ly(i,e,t,n,s,r){let a=new Ic,o=new Id,c=new Set,l=[],h=new Map,u=n.logarithmicDepthBuffer,f={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distance",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function d(v){return c.add(v),v===0?"uv":`uv${v}`}function m(v,w,F,P,O,k){let Y=P.fog,L=O.geometry,H=v.isMeshStandardMaterial||v.isMeshLambertMaterial||v.isMeshPhongMaterial?P.environment:null,Q=v.isMeshStandardMaterial||v.isMeshLambertMaterial&&!v.envMap||v.isMeshPhongMaterial&&!v.envMap,Z=e.get(v.envMap||H,Q),ye=f[v.type],q=n.precision;v.precision!==null&&(q=n.getMaxPrecision(v.precision),q!==v.precision&&dt("WebGLProgram.getParameters:",v.precision,"not supported, using",q,"instead."));let ae=L.morphAttributes.position||L.morphAttributes.normal||L.morphAttributes.color,be=ae!==void 0?ae.length:0,He=0;L.morphAttributes.position!==void 0&&(He=1),L.morphAttributes.normal!==void 0&&(He=2),L.morphAttributes.color!==void 0&&(He=3);let et,te,Ae,ve;if(ye){let Xe=Fs[ye];et=Xe.vertexShader,te=Xe.fragmentShader}else{et=v.vertexShader,te=v.fragmentShader;let Xe=o.getVertexShaderStage(v),Kt=o.getFragmentShaderStage(v);o.update(v,Xe,Kt),Ae=Xe.id,ve=Kt.id}let Ye=i.getRenderTarget(),N=i.state.buffers.depth.getReversed(),K=O.isInstancedMesh===!0,ce=O.isBatchedMesh===!0,he=!!v.map,we=!!v.matcap,Je=!!Z,Ue=Je&&Z.isPMREMTexture===!0,it=!!v.aoMap,Ze=!!v.lightMap,Oe=!!v.bumpMap&&v.wireframe===!1,lt=!!v.normalMap,ot=!!v.displacementMap,yt=!!v.emissiveMap,X=!!v.metalnessMap,I=!!v.roughnessMap,pe=v.anisotropy>0,C=v.clearcoat>0,Fe=v.diffuseRoughness>0,Le=v.dispersion>0,Me=v.retroreflectivity>0,V=v.iridescence>0,Ee=v.sheen>0,fe=v.transmission>0,Ie=pe&&!!v.anisotropyMap,A=C&&!!v.clearcoatMap,M=C&&!!v.clearcoatNormalMap,z=C&&!!v.clearcoatRoughnessMap,de=Fe&&!!v.diffuseRoughnessMap,$=V&&!!v.iridescenceMap,xe=V&&!!v.iridescenceThicknessMap,De=Ee&&!!v.sheenColorMap,le=Ee&&!!v.sheenRoughnessMap,ue=!!v.specularMap,Ce=!!v.specularColorMap,D=!!v.specularIntensityMap,ee=fe&&!!v.transmissionMap,ie=fe&&!!v.thicknessMap,Te=!!v.gradientMap,Se=!!v.alphaMap,Be=v.alphaTest>0,ht=!!v.alphaHash,At=!!v.extensions,Ne=es;v.toneMapped&&(Ye===null||Ye.isXRRenderTarget===!0)&&(Ne=i.toneMapping);let pt=Ue?Z.isCompressedCubeTexture?Z.image[0].mipmaps:Z.mipmaps:null,Tt={shaderID:ye,shaderType:v.type,shaderName:v.name,vertexShader:et,fragmentShader:te,defines:v.defines,customVertexShaderID:Ae,customFragmentShaderID:ve,isRawShaderMaterial:v.isRawShaderMaterial===!0,glslVersion:v.glslVersion,precision:q,batching:ce,batchingColor:ce&&O._colorsTexture!==null,instancing:K,instancingColor:K&&O.instanceColor!==null,instancingMorph:K&&O.morphTexture!==null,outputColorSpace:Ye===null?i.outputColorSpace:Ye.isXRRenderTarget===!0?Ye.texture.colorSpace:It.workingColorSpace,alphaToCoverage:!!v.alphaToCoverage,map:he,matcap:we,envMap:Je,envMapMode:Je&&Z.mapping,envMapPMREM:Ue,envMapMaxLod:Ue?pt.length-1:null,envMapSize:Ue?pt[0].width:null,aoMap:it,lightMap:Ze,bumpMap:Oe,normalMap:lt,displacementMap:ot,emissiveMap:yt,normalMapObjectSpace:lt&&v.normalMapType===_m,normalMapTangentSpace:lt&&v.normalMapType===Mu,packedNormalMap:lt&&v.normalMapType===Mu&&Dy(v.normalMap.format),metalnessMap:X,roughnessMap:I,anisotropy:pe,anisotropyMap:Ie,clearcoat:C,clearcoatMap:A,clearcoatNormalMap:M,clearcoatRoughnessMap:z,diffuseRoughness:Fe,diffuseRoughnessMap:de,dispersion:Le,retroreflection:Me,iridescence:V,iridescenceMap:$,iridescenceThicknessMap:xe,sheen:Ee,sheenColorMap:De,sheenRoughnessMap:le,specularMap:ue,specularColorMap:Ce,specularIntensityMap:D,transmission:fe,transmissionMap:ee,thicknessMap:ie,gradientMap:Te,opaque:v.transparent===!1&&v.blending===Vo&&v.alphaToCoverage===!1,alphaMap:Se,alphaTest:Be,alphaHash:ht,combine:v.combine,mapUv:he&&d(v.map.channel),aoMapUv:it&&d(v.aoMap.channel),lightMapUv:Ze&&d(v.lightMap.channel),bumpMapUv:Oe&&d(v.bumpMap.channel),normalMapUv:lt&&d(v.normalMap.channel),displacementMapUv:ot&&d(v.displacementMap.channel),emissiveMapUv:yt&&d(v.emissiveMap.channel),metalnessMapUv:X&&d(v.metalnessMap.channel),roughnessMapUv:I&&d(v.roughnessMap.channel),anisotropyMapUv:Ie&&d(v.anisotropyMap.channel),clearcoatMapUv:A&&d(v.clearcoatMap.channel),clearcoatNormalMapUv:M&&d(v.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:z&&d(v.clearcoatRoughnessMap.channel),diffuseRoughnessMapUv:de&&d(v.diffuseRoughnessMap.channel),iridescenceMapUv:$&&d(v.iridescenceMap.channel),iridescenceThicknessMapUv:xe&&d(v.iridescenceThicknessMap.channel),sheenColorMapUv:De&&d(v.sheenColorMap.channel),sheenRoughnessMapUv:le&&d(v.sheenRoughnessMap.channel),specularMapUv:ue&&d(v.specularMap.channel),specularColorMapUv:Ce&&d(v.specularColorMap.channel),specularIntensityMapUv:D&&d(v.specularIntensityMap.channel),transmissionMapUv:ee&&d(v.transmissionMap.channel),thicknessMapUv:ie&&d(v.thicknessMap.channel),alphaMapUv:Se&&d(v.alphaMap.channel),vertexTangents:!!L.attributes.tangent&&(lt||pe),vertexNormals:!!L.attributes.normal,vertexColors:v.vertexColors,vertexAlphas:v.vertexColors===!0&&!!L.attributes.color&&L.attributes.color.itemSize===4,pointsUvs:O.isPoints===!0&&!!L.attributes.uv&&(he||Se),fog:!!Y,useFog:v.fog===!0,fogExp2:!!Y&&Y.isFogExp2,flatShading:v.wireframe===!1&&(v.flatShading===!0||L.attributes.normal===void 0&&lt===!1&&(v.isMeshLambertMaterial||v.isMeshPhongMaterial||v.isMeshStandardMaterial||v.isMeshPhysicalMaterial)),sizeAttenuation:v.sizeAttenuation===!0,logarithmicDepthBuffer:u,reversedDepthBuffer:N,skinning:O.isSkinnedMesh===!0,hasPositionAttribute:L.attributes.position!==void 0,morphTargets:L.morphAttributes.position!==void 0,morphNormals:L.morphAttributes.normal!==void 0,morphColors:L.morphAttributes.color!==void 0,morphTargetsCount:be,morphTextureStride:He,numSunLights:w.sun.length,numDirLights:w.directional.length,numPointLights:w.point.length,numSpotLights:w.spot.length,numSpotLightMaps:w.spotLightMap.length,numRectAreaLights:w.rectArea.length,numHemiLights:w.hemi.length,numSunLightShadows:w.sunShadowMap.length,numDirLightShadows:w.directionalShadowMap.length,numPointLightShadows:w.pointShadowMap.length,numSpotLightShadows:w.spotShadowMap.length,numSpotLightShadowsWithMaps:w.numSpotLightShadowsWithMaps,numLightProbes:w.numLightProbes,numLightProbeGrids:k.filter(Xe=>Xe.texture!==null).length,numClippingPlanes:r.numPlanes,numClipIntersection:r.numIntersection,dithering:v.dithering,shadowMapEnabled:i.shadowMap.enabled&&F.length>0,shadowMapType:i.shadowMap.type,toneMapping:Ne,decodeVideoTexture:he&&v.map.isVideoTexture===!0&&It.getTransfer(v.map.colorSpace)===Yt,decodeVideoTextureEmissive:yt&&v.emissiveMap.isVideoTexture===!0&&It.getTransfer(v.emissiveMap.colorSpace)===Yt,premultipliedAlpha:v.premultipliedAlpha,doubleSided:v.side===Dn,flipSided:v.side===ti,useDepthPacking:v.depthPacking>=0,depthPacking:v.depthPacking||0,index0AttributeName:v.index0AttributeName,extensionClipCullDistance:At&&v.extensions.clipCullDistance===!0&&t.has("WEBGL_clip_cull_distance"),extensionMultiDraw:(At&&v.extensions.multiDraw===!0||ce)&&t.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:t.has("KHR_parallel_shader_compile"),customProgramCacheKey:v.customProgramCacheKey()};return Tt.vertexUv1s=c.has(1),Tt.vertexUv2s=c.has(2),Tt.vertexUv3s=c.has(3),c.clear(),Tt}function x(v){let w=[];if(v.shaderID?w.push(v.shaderID):(w.push(v.customVertexShaderID),w.push(v.customFragmentShaderID)),v.defines!==void 0)for(let F in v.defines)w.push(F),w.push(v.defines[F]);return v.isRawShaderMaterial===!1&&(g(w,v),p(w,v),w.push(i.outputColorSpace)),w.push(v.customProgramCacheKey),w.join()}function g(v,w){v.push(w.precision),v.push(w.outputColorSpace),v.push(w.envMapMode),v.push(w.envMapPMREM),v.push(w.envMapMaxLod),v.push(w.envMapSize),v.push(w.mapUv),v.push(w.alphaMapUv),v.push(w.lightMapUv),v.push(w.aoMapUv),v.push(w.bumpMapUv),v.push(w.normalMapUv),v.push(w.displacementMapUv),v.push(w.emissiveMapUv),v.push(w.metalnessMapUv),v.push(w.roughnessMapUv),v.push(w.anisotropyMapUv),v.push(w.clearcoatMapUv),v.push(w.clearcoatNormalMapUv),v.push(w.clearcoatRoughnessMapUv),v.push(w.diffuseRoughnessMapUv),v.push(w.iridescenceMapUv),v.push(w.iridescenceThicknessMapUv),v.push(w.sheenColorMapUv),v.push(w.sheenRoughnessMapUv),v.push(w.specularMapUv),v.push(w.specularColorMapUv),v.push(w.specularIntensityMapUv),v.push(w.transmissionMapUv),v.push(w.thicknessMapUv),v.push(w.combine),v.push(w.fogExp2),v.push(w.sizeAttenuation),v.push(w.morphTargetsCount),v.push(w.numSunLights),v.push(w.numDirLights),v.push(w.numPointLights),v.push(w.numSpotLights),v.push(w.numSpotLightMaps),v.push(w.numHemiLights),v.push(w.numRectAreaLights),v.push(w.numSunLightShadows),v.push(w.numDirLightShadows),v.push(w.numPointLightShadows),v.push(w.numSpotLightShadows),v.push(w.numSpotLightShadowsWithMaps),v.push(w.numLightProbes),v.push(w.numLightProbeGrids),v.push(w.shadowMapType),v.push(w.toneMapping),v.push(w.numClippingPlanes),v.push(w.numClipIntersection),v.push(w.depthPacking)}function p(v,w){a.disableAll(),w.instancing&&a.enable(0),w.instancingColor&&a.enable(1),w.instancingMorph&&a.enable(2),w.matcap&&a.enable(3),w.envMap&&a.enable(4),w.normalMapObjectSpace&&a.enable(5),w.normalMapTangentSpace&&a.enable(6),w.clearcoat&&a.enable(7),w.iridescence&&a.enable(8),w.alphaTest&&a.enable(9),w.vertexColors&&a.enable(10),w.vertexAlphas&&a.enable(11),w.vertexUv1s&&a.enable(12),w.vertexUv2s&&a.enable(13),w.vertexUv3s&&a.enable(14),w.vertexTangents&&a.enable(15),w.anisotropy&&a.enable(16),w.alphaHash&&a.enable(17),w.batching&&a.enable(18),w.dispersion&&a.enable(19),w.retroreflection&&a.enable(24),w.diffuseRoughness&&a.enable(25),w.batchingColor&&a.enable(20),w.gradientMap&&a.enable(21),w.packedNormalMap&&a.enable(22),w.vertexNormals&&a.enable(23),v.push(a.mask),a.disableAll(),w.fog&&a.enable(0),w.useFog&&a.enable(1),w.flatShading&&a.enable(2),w.logarithmicDepthBuffer&&a.enable(3),w.reversedDepthBuffer&&a.enable(4),w.skinning&&a.enable(5),w.morphTargets&&a.enable(6),w.morphNormals&&a.enable(7),w.morphColors&&a.enable(8),w.premultipliedAlpha&&a.enable(9),w.shadowMapEnabled&&a.enable(10),w.doubleSided&&a.enable(11),w.flipSided&&a.enable(12),w.useDepthPacking&&a.enable(13),w.dithering&&a.enable(14),w.transmission&&a.enable(15),w.sheen&&a.enable(16),w.opaque&&a.enable(17),w.pointsUvs&&a.enable(18),w.decodeVideoTexture&&a.enable(19),w.decodeVideoTextureEmissive&&a.enable(20),w.alphaToCoverage&&a.enable(21),w.numLightProbeGrids>0&&a.enable(22),w.hasPositionAttribute&&a.enable(23),v.push(a.mask)}function b(v){let w=f[v.type],F;if(w){let P=Fs[w];F=Lm.clone(P.uniforms)}else F=v.uniforms;return F}function y(v,w){let F=h.get(w);return F!==void 0?++F.usedTimes:(F=new Py(i,w,v,s),l.push(F),h.set(w,F)),F}function _(v){if(--v.usedTimes===0){let w=l.indexOf(v);l[w]=l[l.length-1],l.pop(),h.delete(v.cacheKey),v.destroy()}}function S(v){o.remove(v)}function T(){o.dispose()}return{getParameters:m,getProgramCacheKey:x,getUniforms:b,acquireProgram:y,releaseProgram:_,releaseShaderCache:S,programs:l,dispose:T}}function Fy(){let i=new WeakMap;function e(a){return i.has(a)}function t(a){let o=i.get(a);return o===void 0&&(o={},i.set(a,o)),o}function n(a){i.delete(a)}function s(a,o,c){i.get(a)[o]=c}function r(){i=new WeakMap}return{has:e,get:t,remove:n,update:s,dispose:r}}function Ny(i,e){return i.groupOrder!==e.groupOrder?i.groupOrder-e.groupOrder:i.renderOrder!==e.renderOrder?i.renderOrder-e.renderOrder:i.material.id!==e.material.id?i.material.id-e.material.id:i.materialVariant!==e.materialVariant?i.materialVariant-e.materialVariant:i.z!==e.z?i.z-e.z:i.id-e.id}function Qm(i,e){return i.groupOrder!==e.groupOrder?i.groupOrder-e.groupOrder:i.renderOrder!==e.renderOrder?i.renderOrder-e.renderOrder:i.z!==e.z?e.z-i.z:i.id-e.id}function eg(){let i=[],e=0,t=[],n=[],s=[];function r(){e=0,t.length=0,n.length=0,s.length=0}function a(f){let d=0;return f.isInstancedMesh&&(d+=2),f.isSkinnedMesh&&(d+=1),d}function o(f,d,m,x,g,p){let b=i[e];return b===void 0?(b={id:f.id,object:f,geometry:d,material:m,materialVariant:a(f),groupOrder:x,renderOrder:f.renderOrder,z:g,group:p},i[e]=b):(b.id=f.id,b.object=f,b.geometry=d,b.material=m,b.materialVariant=a(f),b.groupOrder=x,b.renderOrder=f.renderOrder,b.z=g,b.group=p),e++,b}function c(f,d,m,x,g,p,b){b.reversedDepth===!0&&(g=-g);let y=o(f,d,m,x,g,p);m.transmission>0?n.push(y):m.transparent===!0?s.push(y):t.push(y)}function l(f,d,m,x,g,p){let b=o(f,d,m,x,g,p);m.transmission>0?n.unshift(b):m.transparent===!0?s.unshift(b):t.unshift(b)}function h(f,d){t.length>1&&t.sort(f||Ny),n.length>1&&n.sort(d||Qm),s.length>1&&s.sort(d||Qm)}function u(){for(let f=e,d=i.length;f<d;f++){let m=i[f];if(m.id===null)break;m.id=null,m.object=null,m.geometry=null,m.material=null,m.group=null}}return{opaque:t,transmissive:n,transparent:s,init:r,push:c,unshift:l,finish:u,sort:h}}function Uy(){let i=new WeakMap;function e(n,s){let r=i.get(n),a;return r===void 0?(a=new eg,i.set(n,[a])):s>=r.length?(a=new eg,r.push(a)):a=r[s],a}function t(){i=new WeakMap}return{get:e,dispose:t}}function Oy(){let i={};return{get:function(e){if(i[e.id]!==void 0)return i[e.id];let t;switch(e.type){case"SunLight":case"DirectionalLight":t={direction:new U,color:new at};break;case"SpotLight":t={position:new U,direction:new U,color:new at,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":t={position:new U,color:new at,distance:0,decay:0};break;case"HemisphereLight":t={direction:new U,skyColor:new at,groundColor:new at};break;case"RectAreaLight":t={color:new at,position:new U,halfWidth:new U,halfHeight:new U};break}return i[e.id]=t,t}}}function By(){let i={};return{get:function(e){if(i[e.id]!==void 0)return i[e.id];let t;switch(e.type){case"SunLight":case"DirectionalLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new ut};break;case"SpotLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new ut};break;case"PointLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new ut,shadowCameraNear:1,shadowCameraFar:1e3};break}return i[e.id]=t,t}}}var ky=0;function zy(i,e){return(e.castShadow?2:0)-(i.castShadow?2:0)+(e.map?1:0)-(i.map?1:0)}function Hy(i){let e=new Oy,t=By(),n={version:0,hash:{sunLength:-1,directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numSunShadows:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],sun:[],sunShadow:[],sunShadowMap:[],sunShadowMatrix:[],sunShadowCascade:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let l=0;l<9;l++)n.probe.push(new U);let s=new U,r=new $e,a=new $e;function o(l){let h=0,u=0,f=0;for(let k=0;k<9;k++)n.probe[k].set(0,0,0);let d=0,m=0,x=0,g=0,p=0,b=0,y=0,_=0,S=0,T=0,v=0,w=0,F=0,P=0;l.sort(zy);for(let k=0,Y=l.length;k<Y;k++){let L=l[k],H=L.color,Q=L.intensity,Z=L.distance,ye=null;if(L.shadow&&L.shadow.map&&(L.shadow.map.texture.format===Gr?ye=L.shadow.map.texture:ye=L.shadow.map.depthTexture||L.shadow.map.texture),L.isAmbientLight)h+=H.r*Q,u+=H.g*Q,f+=H.b*Q;else if(L.isLightProbe){for(let q=0;q<9;q++)n.probe[q].addScaledVector(L.sh.coefficients[q],Q);P++}else if(L.isSunLight){let q=e.get(L);if(q.color.copy(L.color).multiplyScalar(L.intensity),L.castShadow){let ae=L.shadow,be=t.get(L);be.shadowIntensity=ae.intensity,be.shadowBias=ae.bias,be.shadowNormalBias=ae.normalBias,be.shadowRadius=ae.radius,be.shadowMapSize.copy(ae.mapSize).multiply(ae.getFrameExtents()),n.sunShadow[m]=be,n.sunShadowMap[m]=ye;let He=ae.getViewportCount();for(let et=0;et<He;et++)n.sunShadowMatrix[x+et]=ae.getMatrix(et),n.sunShadowCascade[x+et]=ae._cascadeData[et];x+=He,m++}n.sun[d]=q,d++}else if(L.isDirectionalLight){let q=e.get(L);if(q.color.copy(L.color).multiplyScalar(L.intensity),L.castShadow){let ae=L.shadow,be=t.get(L);be.shadowIntensity=ae.intensity,be.shadowBias=ae.bias,be.shadowNormalBias=ae.normalBias,be.shadowRadius=ae.radius,be.shadowMapSize=ae.mapSize,n.directionalShadow[g]=be,n.directionalShadowMap[g]=ye,n.directionalShadowMatrix[g]=L.shadow.matrix,S++}n.directional[g]=q,g++}else if(L.isSpotLight){let q=e.get(L);q.position.setFromMatrixPosition(L.matrixWorld),q.color.copy(H).multiplyScalar(Q),q.distance=Z,q.coneCos=Math.cos(L.angle),q.penumbraCos=Math.cos(L.angle*(1-L.penumbra)),q.decay=L.decay,n.spot[b]=q;let ae=L.shadow;if(L.map&&(n.spotLightMap[w]=L.map,w++,ae.updateMatrices(L),L.castShadow&&F++),n.spotLightMatrix[b]=ae.matrix,L.castShadow){let be=t.get(L);be.shadowIntensity=ae.intensity,be.shadowBias=ae.bias,be.shadowNormalBias=ae.normalBias,be.shadowRadius=ae.radius,be.shadowMapSize=ae.mapSize,n.spotShadow[b]=be,n.spotShadowMap[b]=ye,v++}b++}else if(L.isRectAreaLight){let q=e.get(L);q.color.copy(H).multiplyScalar(Q),q.halfWidth.set(L.width*.5,0,0),q.halfHeight.set(0,L.height*.5,0),n.rectArea[y]=q,y++}else if(L.isPointLight){let q=e.get(L);if(q.color.copy(L.color).multiplyScalar(L.intensity),q.distance=L.distance,q.decay=L.decay,L.castShadow){let ae=L.shadow,be=t.get(L);be.shadowIntensity=ae.intensity,be.shadowBias=ae.bias,be.shadowNormalBias=ae.normalBias,be.shadowRadius=ae.radius,be.shadowMapSize=ae.mapSize,be.shadowCameraNear=ae.camera.near,be.shadowCameraFar=ae.camera.far,n.pointShadow[p]=be,n.pointShadowMap[p]=ye,n.pointShadowMatrix[p]=L.shadow.matrix,T++}n.point[p]=q,p++}else if(L.isHemisphereLight){let q=e.get(L);q.skyColor.copy(L.color).multiplyScalar(Q),q.groundColor.copy(L.groundColor).multiplyScalar(Q),n.hemi[_]=q,_++}}y>0&&(i.has("OES_texture_float_linear")===!0?(n.rectAreaLTC1=Ke.LTC_FLOAT_1,n.rectAreaLTC2=Ke.LTC_FLOAT_2):(n.rectAreaLTC1=Ke.LTC_HALF_1,n.rectAreaLTC2=Ke.LTC_HALF_2)),n.ambient[0]=h,n.ambient[1]=u,n.ambient[2]=f;let O=n.hash;(O.sunLength!==d||O.directionalLength!==g||O.pointLength!==p||O.spotLength!==b||O.rectAreaLength!==y||O.hemiLength!==_||O.numSunShadows!==m||O.numDirectionalShadows!==S||O.numPointShadows!==T||O.numSpotShadows!==v||O.numSpotMaps!==w||O.numLightProbes!==P)&&(n.sun.length=d,n.directional.length=g,n.spot.length=b,n.rectArea.length=y,n.point.length=p,n.hemi.length=_,n.sunShadow.length=m,n.sunShadowMap.length=m,n.sunShadowMatrix.length=x,n.sunShadowCascade.length=x,n.directionalShadow.length=S,n.directionalShadowMap.length=S,n.directionalShadowMatrix.length=S,n.pointShadow.length=T,n.pointShadowMap.length=T,n.pointShadowMatrix.length=T,n.spotShadow.length=v,n.spotShadowMap.length=v,n.spotLightMatrix.length=v+w-F,n.spotLightMap.length=w,n.numSpotLightShadowsWithMaps=F,n.numLightProbes=P,O.sunLength=d,O.directionalLength=g,O.pointLength=p,O.spotLength=b,O.rectAreaLength=y,O.hemiLength=_,O.numSunShadows=m,O.numDirectionalShadows=S,O.numPointShadows=T,O.numSpotShadows=v,O.numSpotMaps=w,O.numLightProbes=P,n.version=ky++)}function c(l,h){let u=0,f=0,d=0,m=0,x=0,g=0,p=h.matrixWorldInverse;for(let b=0,y=l.length;b<y;b++){let _=l[b];if(_.isSunLight){let S=n.sun[u];S.direction.setFromMatrixPosition(_.matrixWorld),S.direction.transformDirection(p),u++}else if(_.isDirectionalLight){let S=n.directional[f];S.direction.setFromMatrixPosition(_.matrixWorld),s.setFromMatrixPosition(_.target.matrixWorld),S.direction.sub(s),S.direction.transformDirection(p),f++}else if(_.isSpotLight){let S=n.spot[m];S.position.setFromMatrixPosition(_.matrixWorld),S.position.applyMatrix4(p),S.direction.setFromMatrixPosition(_.matrixWorld),s.setFromMatrixPosition(_.target.matrixWorld),S.direction.sub(s),S.direction.transformDirection(p),m++}else if(_.isRectAreaLight){let S=n.rectArea[x];S.position.setFromMatrixPosition(_.matrixWorld),S.position.applyMatrix4(p),a.identity(),r.copy(_.matrixWorld),r.premultiply(p),a.extractRotation(r),S.halfWidth.set(_.width*.5,0,0),S.halfHeight.set(0,_.height*.5,0),S.halfWidth.applyMatrix4(a),S.halfHeight.applyMatrix4(a),x++}else if(_.isPointLight){let S=n.point[d];S.position.setFromMatrixPosition(_.matrixWorld),S.position.applyMatrix4(p),d++}else if(_.isHemisphereLight){let S=n.hemi[g];S.direction.setFromMatrixPosition(_.matrixWorld),S.direction.transformDirection(p),g++}}}return{setup:o,setupView:c,state:n}}function tg(i){let e=new Hy(i),t=[],n=[],s=[];function r(u){h.camera=u,t.length=0,n.length=0,s.length=0}function a(u){u.isLightProbeGrid?s.push(u):t.push(u)}function o(u){n.push(u)}function c(){e.setup(t),s.sort((u,f)=>u.priority-f.priority||u.id-f.id)}function l(u){e.setupView(t,u)}let h={lightsArray:t,shadowsArray:n,lightProbeGridArray:s,camera:null,lights:e,transmissionRenderTarget:{},textureUnits:0};return{init:r,state:h,setupLights:c,setupLightsView:l,pushLight:a,pushShadow:o}}function Gy(i){let e=new WeakMap;function t(s,r=0){let a=e.get(s),o;return a===void 0?(o=new tg(i),e.set(s,[o])):r>=a.length?(o=new tg(i),a.push(o)):o=a[r],o}function n(){e=new WeakMap}return{get:t,dispose:n}}var Vy=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,Wy=`uniform sampler2D shadow_pass;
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
}`,qy=[new U(1,0,0),new U(-1,0,0),new U(0,1,0),new U(0,-1,0),new U(0,0,1),new U(0,0,-1)],Xy=[new U(0,-1,0),new U(0,-1,0),new U(0,0,1),new U(0,0,-1),new U(0,-1,0),new U(0,-1,0)],ng=new $e,tl=new U,Td=new U;function jy(i,e,t){let n=new ds,s=new ut,r=new ut,a=new Pt,o=new or,c=new Rh,l={},h=t.maxTextureSize,u={[Is]:ti,[ti]:Is,[Dn]:Dn},f=new on({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new ut},radius:{value:4}},vertexShader:Vy,fragmentShader:Wy}),d=f.clone();d.defines.HORIZONTAL_PASS=1;let m=new Jt;m.setAttribute("position",new zt(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));let x=new kt(m,f),g=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=jc;let p=this.type;this.render=function(T,v,w){if(g.enabled===!1||g.autoUpdate===!1&&g.needsUpdate===!1||T.length===0)return;this.type===Jp&&(dt("WebGLShadowMap: PCFSoftShadowMap has been removed. Using PCFShadowMap instead."),this.type=jc);let F=i.getRenderTarget(),P=i.getActiveCubeFace(),O=i.getActiveMipmapLevel(),k=i.state;k.setBlending(Ta),k.buffers.depth.getReversed()===!0?k.buffers.color.setClear(0,0,0,0):k.buffers.color.setClear(1,1,1,1),k.buffers.depth.setTest(!0),k.setScissorTest(!1);let Y=p!==this.type;Y&&v.traverse(function(L){L.material&&(Array.isArray(L.material)?L.material.forEach(H=>H.needsUpdate=!0):L.material.needsUpdate=!0)});for(let L=0,H=T.length;L<H;L++){let Q=T[L],Z=Q.shadow;if(Z===void 0){dt("WebGLShadowMap:",Q,"has no shadow.");continue}if(Z.autoUpdate===!1&&Z.needsUpdate===!1)continue;s.copy(Z.mapSize);let ye=Z.getFrameExtents();s.multiply(ye),r.copy(Z.mapSize),(s.x>h||s.y>h)&&(s.x>h&&(r.x=Math.floor(h/ye.x),s.x=r.x*ye.x,Z.mapSize.x=r.x),s.y>h&&(r.y=Math.floor(h/ye.y),s.y=r.y*ye.y,Z.mapSize.y=r.y));let q=i.state.buffers.depth.getReversed();if(Z.camera._reversedDepth=q,Z.map===null||Y===!0){if(Z.map!==null&&(Z.map.depthTexture!==null&&(Z.map.depthTexture.dispose(),Z.map.depthTexture=null),Z.map.dispose()),this.type===Go){if(Q.isPointLight){dt("WebGLShadowMap: VSM shadow maps are not supported for PointLights. Use PCF or BasicShadowMap instead.");continue}Z.map=new rn(s.x,s.y,{format:Gr,type:hi,minFilter:Bt,magFilter:Bt,generateMipmaps:!1}),Z.map.texture.name=Q.name+".shadowMap",Z.map.depthTexture=new Pi(s.x,s.y,Wi),Z.map.depthTexture.name=Q.name+".shadowMapDepth",Z.map.depthTexture.format=sr,Z.map.depthTexture.compareFunction=null,Z.map.depthTexture.minFilter=nn,Z.map.depthTexture.magFilter=nn}else Q.isPointLight?(Z.map=new il(s.x),Z.map.depthTexture=new Bc(s.x,Ei)):(Z.map=new rn(s.x,s.y),Z.map.depthTexture=new Pi(s.x,s.y,Ei)),Z.map.depthTexture.name=Q.name+".shadowMap",Z.map.depthTexture.format=sr,this.type===jc?(Z.map.depthTexture.compareFunction=q?fd:Yo,Z.map.depthTexture.minFilter=Bt,Z.map.depthTexture.magFilter=Bt):(Z.map.depthTexture.compareFunction=null,Z.map.depthTexture.minFilter=nn,Z.map.depthTexture.magFilter=nn);Z.camera.updateProjectionMatrix()}Z.map.isWebGLCubeRenderTarget!==!0&&(Z.map.width!==s.x||Z.map.height!==s.y)&&Z.map.setSize(s.x,s.y);let ae=Z.map.isWebGLCubeRenderTarget?6:Z.getViewportCount();Q.isPointLight!==!0&&Z.updateMatrices(Q,w);let be=(Z.camera.layers.mask&4294967294)!==0?Z.camera.layers:w.layers;for(let He=0;He<ae;He++){let et=Z.getCamera(He);if(Q.isPointLight){let te=Z.camera,Ae=Z.matrix,ve=Q.distance||te.far;ve!==te.far&&(te.far=ve,te.updateProjectionMatrix()),tl.setFromMatrixPosition(Q.matrixWorld),te.position.copy(tl),Td.copy(te.position),Td.add(qy[He]),te.up.copy(Xy[He]),te.lookAt(Td),te.updateMatrixWorld(),Ae.makeTranslation(-tl.x,-tl.y,-tl.z),ng.multiplyMatrices(te.projectionMatrix,te.matrixWorldInverse),Z._frustum.setFromProjectionMatrix(ng,te.coordinateSystem,te.reversedDepth)}if(Z.map.isWebGLCubeRenderTarget)i.setRenderTarget(Z.map,He),i.clear();else{He===0&&(i.setRenderTarget(Z.map),i.clear());let te=Z.getViewport(He);a.set(r.x*te.x,r.y*te.y,r.x*te.z,r.y*te.w),k.viewport(a)}n=Z.getFrustum(He),_(v,w,et,Q,be,this.type)}Z.isPointLightShadow!==!0&&this.type===Go&&b(Z,w),Z.needsUpdate=!1}p=this.type,g.needsUpdate=!1,i.setRenderTarget(F,P,O)};function b(T,v){let w=e.update(x);f.defines.VSM_SAMPLES!==T.blurSamples&&(f.defines.VSM_SAMPLES=T.blurSamples,d.defines.VSM_SAMPLES=T.blurSamples,f.needsUpdate=!0,d.needsUpdate=!0),T.mapPass===null?T.mapPass=new rn(s.x,s.y,{format:Gr,type:hi}):(T.mapPass.width!==T.map.width||T.mapPass.height!==T.map.height)&&T.mapPass.setSize(T.map.width,T.map.height),f.uniforms.shadow_pass.value=T.map.depthTexture,f.uniforms.resolution.value.set(T.map.width,T.map.height),f.uniforms.radius.value=T.radius,i.setRenderTarget(T.mapPass),i.clear(),i.renderBufferDirect(v,null,w,f,x,null),d.uniforms.shadow_pass.value=T.mapPass.texture,d.uniforms.resolution.value.set(T.map.width,T.map.height),d.uniforms.radius.value=T.radius,i.setRenderTarget(T.map),i.clear(),i.renderBufferDirect(v,null,w,d,x,null)}function y(T,v,w,F){let P=null,O=w.isPointLight===!0?T.customDistanceMaterial:T.customDepthMaterial;if(O!==void 0)P=O;else if(P=w.isPointLight===!0?c:o,i.localClippingEnabled&&v.clipShadows===!0&&Array.isArray(v.clippingPlanes)&&v.clippingPlanes.length!==0||v.displacementMap&&v.displacementScale!==0||v.alphaMap&&v.alphaTest>0||v.map&&v.alphaTest>0||v.alphaToCoverage===!0){let k=P.uuid,Y=v.uuid,L=l[k];L===void 0&&(L={},l[k]=L);let H=L[Y];H===void 0&&(H=P.clone(),L[Y]=H,v.addEventListener("dispose",S)),P=H}if(P.visible=v.visible,P.wireframe=v.wireframe,F===Go?P.side=v.shadowSide!==null?v.shadowSide:v.side:P.side=v.shadowSide!==null?v.shadowSide:u[v.side],P.alphaMap=v.alphaMap,P.alphaTest=v.alphaToCoverage===!0?.5:v.alphaTest,P.map=v.map,P.clipShadows=v.clipShadows,P.clippingPlanes=v.clippingPlanes,P.clipIntersection=v.clipIntersection,P.displacementMap=v.displacementMap,P.displacementScale=v.displacementScale,P.displacementBias=v.displacementBias,P.wireframeLinewidth=v.wireframeLinewidth,P.linewidth=v.linewidth,w.isPointLight===!0&&P.isMeshDistanceMaterial===!0){let k=i.properties.get(P);k.light=w}return P}function _(T,v,w,F,P,O){if(T.visible===!1)return;if(T.layers.test(P)&&(T.isMesh||T.isLine||T.isPoints)&&(T.castShadow||T.receiveShadow&&O===Go)&&(!T.frustumCulled||T.intersectsFrustum(n))){T.modelViewMatrix.multiplyMatrices(w.matrixWorldInverse,T.matrixWorld);let L=e.update(T),H=T.material;if(Array.isArray(H)){let Q=L.groups;for(let Z=0,ye=Q.length;Z<ye;Z++){let q=Q[Z],ae=H[q.materialIndex];if(ae&&ae.visible){let be=y(T,ae,F,O);T.onBeforeShadow(i,T,v,w,L,be,q),i.renderBufferDirect(w,null,L,be,T,q),T.onAfterShadow(i,T,v,w,L,be,q)}}}else if(H.visible){let Q=y(T,H,F,O);T.onBeforeShadow(i,T,v,w,L,Q,null),i.renderBufferDirect(w,null,L,Q,T,null),T.onAfterShadow(i,T,v,w,L,Q,null)}}let Y=T.children;for(let L=0,H=Y.length;L<H;L++)_(Y[L],v,w,F,P,O)}function S(T){T.target.removeEventListener("dispose",S);for(let w in l){let F=l[w],P=T.target.uuid;P in F&&(F[P].dispose(),delete F[P])}}}function Ky(i,e){function t(){let D=!1,ee=new Pt,ie=null,Te=new Pt(0,0,0,0);return{setMask:function(Se){ie!==Se&&!D&&(i.colorMask(Se,Se,Se,Se),ie=Se)},setLocked:function(Se){D=Se},setClear:function(Se,Be,ht,At,Ne){Ne===!0&&(Se*=At,Be*=At,ht*=At),ee.set(Se,Be,ht,At),Te.equals(ee)===!1&&(i.clearColor(Se,Be,ht,At),Te.copy(ee))},reset:function(){D=!1,ie=null,Te.set(-1,0,0,0)}}}function n(){let D=!1,ee=!1,ie=null,Te=null,Se=null;return{setReversed:function(Be){if(ee!==Be){let ht=e.get("EXT_clip_control");Be?ht.clipControlEXT(ht.LOWER_LEFT_EXT,ht.ZERO_TO_ONE_EXT):ht.clipControlEXT(ht.LOWER_LEFT_EXT,ht.NEGATIVE_ONE_TO_ONE_EXT),ee=Be;let At=Se;Se=null,this.setClear(At)}},getReversed:function(){return ee},setTest:function(Be){Be?N(i.DEPTH_TEST):K(i.DEPTH_TEST)},setMask:function(Be){ie!==Be&&!D&&(i.depthMask(Be),ie=Be)},setFunc:function(Be){if(ee&&(Be=Pm[Be]),Te!==Be){switch(Be){case ph:i.depthFunc(i.NEVER);break;case mh:i.depthFunc(i.ALWAYS);break;case gh:i.depthFunc(i.LESS);break;case To:i.depthFunc(i.LEQUAL);break;case bh:i.depthFunc(i.EQUAL);break;case xh:i.depthFunc(i.GEQUAL);break;case vh:i.depthFunc(i.GREATER);break;case _h:i.depthFunc(i.NOTEQUAL);break;default:i.depthFunc(i.LEQUAL)}Te=Be}},setLocked:function(Be){D=Be},setClear:function(Be){Se!==Be&&(Se=Be,ee&&(Be=1-Be),i.clearDepth(Be))},reset:function(){D=!1,ie=null,Te=null,Se=null,ee=!1}}}function s(){let D=!1,ee=null,ie=null,Te=null,Se=null,Be=null,ht=null,At=null,Ne=null;return{setTest:function(pt){D||(pt?N(i.STENCIL_TEST):K(i.STENCIL_TEST))},setMask:function(pt){ee!==pt&&!D&&(i.stencilMask(pt),ee=pt)},setFunc:function(pt,Tt,Xe){(ie!==pt||Te!==Tt||Se!==Xe)&&(i.stencilFunc(pt,Tt,Xe),ie=pt,Te=Tt,Se=Xe)},setOp:function(pt,Tt,Xe){(Be!==pt||ht!==Tt||At!==Xe)&&(i.stencilOp(pt,Tt,Xe),Be=pt,ht=Tt,At=Xe)},setLocked:function(pt){D=pt},setClear:function(pt){Ne!==pt&&(i.clearStencil(pt),Ne=pt)},reset:function(){D=!1,ee=null,ie=null,Te=null,Se=null,Be=null,ht=null,At=null,Ne=null}}}let r=new t,a=new n,o=new s,c={},l=new WeakMap,h={},u={},f={},d=new WeakMap,m=[],x=null,g=!1,p=null,b=null,y=null,_=null,S=null,T=null,v=null,w=new at(0,0,0),F=0,P=!1,O=null,k=null,Y=null,L=null,H=null,Q=i.getParameter(i.MAX_COMBINED_TEXTURE_IMAGE_UNITS),Z=!1,ye=0,q=i.getParameter(i.VERSION);q.indexOf("WebGL")!==-1?(ye=parseFloat(/^WebGL (\d)/.exec(q)[1]),Z=ye>=1):q.indexOf("OpenGL ES")!==-1&&(ye=parseFloat(/^OpenGL ES (\d)/.exec(q)[1]),Z=ye>=2);let ae=null,be={},He=i.getParameter(i.SCISSOR_BOX),et=i.getParameter(i.VIEWPORT),te=new Pt().fromArray(He),Ae=new Pt().fromArray(et);function ve(D,ee,ie,Te){let Se=new Uint8Array(4),Be=i.createTexture();i.bindTexture(D,Be),i.texParameteri(D,i.TEXTURE_MIN_FILTER,i.NEAREST),i.texParameteri(D,i.TEXTURE_MAG_FILTER,i.NEAREST);for(let ht=0;ht<ie;ht++)D===i.TEXTURE_3D||D===i.TEXTURE_2D_ARRAY?i.texImage3D(ee,0,i.RGBA,1,1,Te,0,i.RGBA,i.UNSIGNED_BYTE,Se):i.texImage2D(ee+ht,0,i.RGBA,1,1,0,i.RGBA,i.UNSIGNED_BYTE,Se);return Be}let Ye={};Ye[i.TEXTURE_2D]=ve(i.TEXTURE_2D,i.TEXTURE_2D,1),Ye[i.TEXTURE_CUBE_MAP]=ve(i.TEXTURE_CUBE_MAP,i.TEXTURE_CUBE_MAP_POSITIVE_X,6),Ye[i.TEXTURE_2D_ARRAY]=ve(i.TEXTURE_2D_ARRAY,i.TEXTURE_2D_ARRAY,1,1),Ye[i.TEXTURE_3D]=ve(i.TEXTURE_3D,i.TEXTURE_3D,1,1),r.setClear(0,0,0,1),a.setClear(1),o.setClear(0),N(i.DEPTH_TEST),a.setFunc(To),Oe(!1),lt(qf),N(i.CULL_FACE),it(Ta);function N(D){h[D]!==!0&&(i.enable(D),h[D]=!0)}function K(D){h[D]!==!1&&(i.disable(D),h[D]=!1)}function ce(D,ee){return f[D]!==ee?(i.bindFramebuffer(D,ee),f[D]=ee,D===i.DRAW_FRAMEBUFFER&&(f[i.FRAMEBUFFER]=ee),D===i.FRAMEBUFFER&&(f[i.DRAW_FRAMEBUFFER]=ee),!0):!1}function he(D,ee){let ie=m,Te=!1;if(D){ie=d.get(ee),ie===void 0&&(ie=[],d.set(ee,ie));let Se=D.textures;if(ie.length!==Se.length||ie[0]!==i.COLOR_ATTACHMENT0){for(let Be=0,ht=Se.length;Be<ht;Be++)ie[Be]=i.COLOR_ATTACHMENT0+Be;ie.length=Se.length,Te=!0}}else ie[0]!==i.BACK&&(ie[0]=i.BACK,Te=!0);Te&&i.drawBuffers(ie)}function we(D){return x!==D?(i.useProgram(D),x=D,!0):!1}let Je={[Aa]:i.FUNC_ADD,[$p]:i.FUNC_SUBTRACT,[Qp]:i.FUNC_REVERSE_SUBTRACT};Je[em]=i.MIN,Je[tm]=i.MAX;let Ue={[nm]:i.ZERO,[im]:i.ONE,[sm]:i.SRC_COLOR,[Kf]:i.SRC_ALPHA,[hm]:i.SRC_ALPHA_SATURATE,[cm]:i.DST_COLOR,[am]:i.DST_ALPHA,[rm]:i.ONE_MINUS_SRC_COLOR,[Yf]:i.ONE_MINUS_SRC_ALPHA,[lm]:i.ONE_MINUS_DST_COLOR,[om]:i.ONE_MINUS_DST_ALPHA,[um]:i.CONSTANT_COLOR,[fm]:i.ONE_MINUS_CONSTANT_COLOR,[dm]:i.CONSTANT_ALPHA,[pm]:i.ONE_MINUS_CONSTANT_ALPHA};function it(D,ee,ie,Te,Se,Be,ht,At,Ne,pt){if(D===Ta){g===!0&&(K(i.BLEND),g=!1);return}if(g===!1&&(N(i.BLEND),g=!0),D!==Zp){if(D!==p||pt!==P){if((b!==Aa||S!==Aa)&&(i.blendEquation(i.FUNC_ADD),b=Aa,S=Aa),pt)switch(D){case Vo:i.blendFuncSeparate(i.ONE,i.ONE_MINUS_SRC_ALPHA,i.ONE,i.ONE_MINUS_SRC_ALPHA);break;case Hr:i.blendFunc(i.ONE,i.ONE);break;case Xf:i.blendFuncSeparate(i.ZERO,i.ONE_MINUS_SRC_COLOR,i.ZERO,i.ONE);break;case jf:i.blendFuncSeparate(i.DST_COLOR,i.ONE_MINUS_SRC_ALPHA,i.ZERO,i.ONE);break;default:wt("WebGLState: Invalid blending: ",D);break}else switch(D){case Vo:i.blendFuncSeparate(i.SRC_ALPHA,i.ONE_MINUS_SRC_ALPHA,i.ONE,i.ONE_MINUS_SRC_ALPHA);break;case Hr:i.blendFuncSeparate(i.SRC_ALPHA,i.ONE,i.ONE,i.ONE);break;case Xf:wt("WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true");break;case jf:wt("WebGLState: MultiplyBlending requires material.premultipliedAlpha = true");break;default:wt("WebGLState: Invalid blending: ",D);break}y=null,_=null,T=null,v=null,w.set(0,0,0),F=0,p=D,P=pt}return}Se=Se||ee,Be=Be||ie,ht=ht||Te,(ee!==b||Se!==S)&&(i.blendEquationSeparate(Je[ee],Je[Se]),b=ee,S=Se),(ie!==y||Te!==_||Be!==T||ht!==v)&&(i.blendFuncSeparate(Ue[ie],Ue[Te],Ue[Be],Ue[ht]),y=ie,_=Te,T=Be,v=ht),(At.equals(w)===!1||Ne!==F)&&(i.blendColor(At.r,At.g,At.b,Ne),w.copy(At),F=Ne),p=D,P=!1}function Ze(D,ee){D.side===Dn?K(i.CULL_FACE):N(i.CULL_FACE);let ie=D.side===ti;ee&&(ie=!ie),Oe(ie),D.blending===Vo&&D.transparent===!1?it(Ta):it(D.blending,D.blendEquation,D.blendSrc,D.blendDst,D.blendEquationAlpha,D.blendSrcAlpha,D.blendDstAlpha,D.blendColor,D.blendAlpha,D.premultipliedAlpha),a.setFunc(D.depthFunc),a.setTest(D.depthTest),a.setMask(D.depthWrite),r.setMask(D.colorWrite);let Te=D.stencilWrite;o.setTest(Te),Te&&(o.setMask(D.stencilWriteMask),o.setFunc(D.stencilFunc,D.stencilRef,D.stencilFuncMask),o.setOp(D.stencilFail,D.stencilZFail,D.stencilZPass)),yt(D.polygonOffset,D.polygonOffsetFactor,D.polygonOffsetUnits),D.alphaToCoverage===!0?N(i.SAMPLE_ALPHA_TO_COVERAGE):K(i.SAMPLE_ALPHA_TO_COVERAGE)}function Oe(D){O!==D&&(D?i.frontFace(i.CW):i.frontFace(i.CCW),O=D)}function lt(D){D!==Kp?(N(i.CULL_FACE),D!==k&&(D===qf?i.cullFace(i.BACK):D===Yp?i.cullFace(i.FRONT):i.cullFace(i.FRONT_AND_BACK))):K(i.CULL_FACE),k=D}function ot(D){D!==Y&&(Z&&i.lineWidth(D),Y=D)}function yt(D,ee,ie){D?(N(i.POLYGON_OFFSET_FILL),(L!==ee||H!==ie)&&(L=ee,H=ie,a.getReversed()&&(ee=-ee,ie=-ie),i.polygonOffset(ee,ie))):K(i.POLYGON_OFFSET_FILL)}function X(D){D?N(i.SCISSOR_TEST):K(i.SCISSOR_TEST)}function I(D){D===void 0&&(D=i.TEXTURE0+Q-1),ae!==D&&(i.activeTexture(D),ae=D)}function pe(D,ee,ie){ie===void 0&&(ae===null?ie=i.TEXTURE0+Q-1:ie=ae);let Te=be[ie];Te===void 0&&(Te={type:void 0,texture:void 0},be[ie]=Te),(Te.type!==D||Te.texture!==ee)&&(ae!==ie&&(i.activeTexture(ie),ae=ie),i.bindTexture(D,ee||Ye[D]),Te.type=D,Te.texture=ee)}function C(){let D=be[ae];D!==void 0&&D.type!==void 0&&(i.bindTexture(D.type,null),D.type=void 0,D.texture=void 0)}function Fe(){try{i.compressedTexImage2D(...arguments)}catch(D){wt("WebGLState:",D)}}function Le(){try{i.compressedTexImage3D(...arguments)}catch(D){wt("WebGLState:",D)}}function Me(){try{i.texSubImage2D(...arguments)}catch(D){wt("WebGLState:",D)}}function V(){try{i.texSubImage3D(...arguments)}catch(D){wt("WebGLState:",D)}}function Ee(){try{i.compressedTexSubImage2D(...arguments)}catch(D){wt("WebGLState:",D)}}function fe(){try{i.compressedTexSubImage3D(...arguments)}catch(D){wt("WebGLState:",D)}}function Ie(){try{i.texStorage2D(...arguments)}catch(D){wt("WebGLState:",D)}}function A(){try{i.texStorage3D(...arguments)}catch(D){wt("WebGLState:",D)}}function M(){try{i.texImage2D(...arguments)}catch(D){wt("WebGLState:",D)}}function z(){try{i.texImage3D(...arguments)}catch(D){wt("WebGLState:",D)}}function de(D){return u[D]!==void 0?u[D]:i.getParameter(D)}function $(D,ee){u[D]!==ee&&(i.pixelStorei(D,ee),u[D]=ee)}function xe(D){te.equals(D)===!1&&(i.scissor(D.x,D.y,D.z,D.w),te.copy(D))}function De(D){Ae.equals(D)===!1&&(i.viewport(D.x,D.y,D.z,D.w),Ae.copy(D))}function le(D,ee){let ie=l.get(ee);ie===void 0&&(ie=new WeakMap,l.set(ee,ie));let Te=ie.get(D);Te===void 0&&(Te=i.getUniformBlockIndex(ee,D.name),i.uniformBlockBinding(ee,Te,Te),ie.set(D,Te))}function ue(D,ee,ie){let Se=l.get(ee).get(D);c[Se]!==ie&&(i.bindBufferBase(i.UNIFORM_BUFFER,Se,ie),c[Se]=ie)}function Ce(){i.disable(i.BLEND),i.disable(i.CULL_FACE),i.disable(i.DEPTH_TEST),i.disable(i.POLYGON_OFFSET_FILL),i.disable(i.SCISSOR_TEST),i.disable(i.STENCIL_TEST),i.disable(i.SAMPLE_ALPHA_TO_COVERAGE),i.blendEquation(i.FUNC_ADD),i.blendFunc(i.ONE,i.ZERO),i.blendFuncSeparate(i.ONE,i.ZERO,i.ONE,i.ZERO),i.blendColor(0,0,0,0),i.colorMask(!0,!0,!0,!0),i.clearColor(0,0,0,0),i.depthMask(!0),i.depthFunc(i.LESS),a.setReversed(!1),i.clearDepth(1),i.stencilMask(4294967295),i.stencilFunc(i.ALWAYS,0,4294967295),i.stencilOp(i.KEEP,i.KEEP,i.KEEP),i.clearStencil(0),i.cullFace(i.BACK),i.frontFace(i.CCW),i.polygonOffset(0,0),i.activeTexture(i.TEXTURE0),i.bindFramebuffer(i.FRAMEBUFFER,null),i.bindFramebuffer(i.DRAW_FRAMEBUFFER,null),i.bindFramebuffer(i.READ_FRAMEBUFFER,null),i.useProgram(null),i.lineWidth(1),i.scissor(0,0,i.canvas.width,i.canvas.height),i.viewport(0,0,i.canvas.width,i.canvas.height),i.pixelStorei(i.PACK_ALIGNMENT,4),i.pixelStorei(i.UNPACK_ALIGNMENT,4),i.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,!1),i.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),i.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,i.BROWSER_DEFAULT_WEBGL),i.pixelStorei(i.PACK_ROW_LENGTH,0),i.pixelStorei(i.PACK_SKIP_PIXELS,0),i.pixelStorei(i.PACK_SKIP_ROWS,0),i.pixelStorei(i.UNPACK_ROW_LENGTH,0),i.pixelStorei(i.UNPACK_IMAGE_HEIGHT,0),i.pixelStorei(i.UNPACK_SKIP_PIXELS,0),i.pixelStorei(i.UNPACK_SKIP_ROWS,0),i.pixelStorei(i.UNPACK_SKIP_IMAGES,0),h={},u={},ae=null,be={},f={},c={},d=new WeakMap,m=[],x=null,g=!1,p=null,b=null,y=null,_=null,S=null,T=null,v=null,w=new at(0,0,0),F=0,P=!1,O=null,k=null,Y=null,L=null,H=null,te.set(0,0,i.canvas.width,i.canvas.height),Ae.set(0,0,i.canvas.width,i.canvas.height),r.reset(),a.reset(),o.reset()}return{buffers:{color:r,depth:a,stencil:o},enable:N,disable:K,bindFramebuffer:ce,drawBuffers:he,useProgram:we,setBlending:it,setMaterial:Ze,setFlipSided:Oe,setCullFace:lt,setLineWidth:ot,setPolygonOffset:yt,setScissorTest:X,activeTexture:I,bindTexture:pe,unbindTexture:C,compressedTexImage2D:Fe,compressedTexImage3D:Le,texImage2D:M,texImage3D:z,pixelStorei:$,getParameter:de,updateUBOMapping:le,uniformBlockBinding:ue,texStorage2D:Ie,texStorage3D:A,texSubImage2D:Me,texSubImage3D:V,compressedTexSubImage2D:Ee,compressedTexSubImage3D:fe,scissor:xe,viewport:De,reset:Ce}}function Yy(i,e,t,n,s,r,a){let o=e.has("WEBGL_multisampled_render_to_texture")?e.get("WEBGL_multisampled_render_to_texture"):null,c=typeof navigator>"u"?!1:/OculusBrowser/g.test(navigator.userAgent),l=new ut,h=new WeakMap,u=new Set,f,d=new WeakMap,m=new Set,x=new FinalizationRegistry(A=>m.delete(A)),g=!1;try{g=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch{}function p(A,M){return g?new OffscreenCanvas(A,M):Co("canvas")}function b(A,M,z){let de=1,$=Ie(A);if(($.width>z||$.height>z)&&(de=z/Math.max($.width,$.height)),de<1)if(typeof HTMLImageElement<"u"&&A instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&A instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&A instanceof ImageBitmap||typeof VideoFrame<"u"&&A instanceof VideoFrame){let xe=Math.floor(de*$.width),De=Math.floor(de*$.height);f===void 0&&(f=p(xe,De));let le=M?p(xe,De):f;return le.width=xe,le.height=De,le.getContext("2d").drawImage(A,0,0,xe,De),dt("WebGLRenderer: Texture has been resized from ("+$.width+"x"+$.height+") to ("+xe+"x"+De+")."),le}else return"data"in A&&dt("WebGLRenderer: Image in DataTexture is too big ("+$.width+"x"+$.height+")."),A;return A}function y(A){return A.generateMipmaps}function _(A){i.generateMipmap(A)}function S(A){return A.isWebGLCubeRenderTarget?i.TEXTURE_CUBE_MAP:A.isWebGL3DRenderTarget?i.TEXTURE_3D:A.isWebGLArrayRenderTarget||A.isCompressedArrayTexture?i.TEXTURE_2D_ARRAY:i.TEXTURE_2D}function T(A,M,z,de,$,xe=!1){if(A!==null){if(i[A]!==void 0)return i[A];dt("WebGLRenderer: Attempt to use non-existing WebGL internal format '"+A+"'")}let De;de&&(De=e.get("EXT_texture_norm16"),De||dt("WebGLRenderer: Unable to use normalized textures without EXT_texture_norm16 extension"));let le=M;if(M===i.RED&&(z===i.FLOAT&&(le=i.R32F),z===i.HALF_FLOAT&&(le=i.R16F),z===i.UNSIGNED_BYTE&&(le=i.R8),z===i.UNSIGNED_SHORT&&De&&(le=De.R16_EXT),z===i.SHORT&&De&&(le=De.R16_SNORM_EXT)),M===i.RED_INTEGER&&(z===i.UNSIGNED_BYTE&&(le=i.R8UI),z===i.UNSIGNED_SHORT&&(le=i.R16UI),z===i.UNSIGNED_INT&&(le=i.R32UI),z===i.BYTE&&(le=i.R8I),z===i.SHORT&&(le=i.R16I),z===i.INT&&(le=i.R32I)),M===i.RG&&(z===i.FLOAT&&(le=i.RG32F),z===i.HALF_FLOAT&&(le=i.RG16F),z===i.UNSIGNED_BYTE&&(le=i.RG8),z===i.UNSIGNED_SHORT&&De&&(le=De.RG16_EXT),z===i.SHORT&&De&&(le=De.RG16_SNORM_EXT)),M===i.RG_INTEGER&&(z===i.UNSIGNED_BYTE&&(le=i.RG8UI),z===i.UNSIGNED_SHORT&&(le=i.RG16UI),z===i.UNSIGNED_INT&&(le=i.RG32UI),z===i.BYTE&&(le=i.RG8I),z===i.SHORT&&(le=i.RG16I),z===i.INT&&(le=i.RG32I)),M===i.RGB_INTEGER&&(z===i.UNSIGNED_BYTE&&(le=i.RGB8UI),z===i.UNSIGNED_SHORT&&(le=i.RGB16UI),z===i.UNSIGNED_INT&&(le=i.RGB32UI),z===i.BYTE&&(le=i.RGB8I),z===i.SHORT&&(le=i.RGB16I),z===i.INT&&(le=i.RGB32I)),M===i.RGBA_INTEGER&&(z===i.UNSIGNED_BYTE&&(le=i.RGBA8UI),z===i.UNSIGNED_SHORT&&(le=i.RGBA16UI),z===i.UNSIGNED_INT&&(le=i.RGBA32UI),z===i.BYTE&&(le=i.RGBA8I),z===i.SHORT&&(le=i.RGBA16I),z===i.INT&&(le=i.RGBA32I)),M===i.RGB&&(z===i.UNSIGNED_SHORT&&De&&(le=De.RGB16_EXT),z===i.SHORT&&De&&(le=De.RGB16_SNORM_EXT),z===i.UNSIGNED_INT_5_9_9_9_REV&&(le=i.RGB9_E5),z===i.UNSIGNED_INT_10F_11F_11F_REV&&(le=i.R11F_G11F_B10F)),M===i.RGBA){let ue=xe?Cc:It.getTransfer($);z===i.FLOAT&&(le=i.RGBA32F),z===i.HALF_FLOAT&&(le=i.RGBA16F),z===i.UNSIGNED_BYTE&&(le=ue===Yt?i.SRGB8_ALPHA8:i.RGBA8),z===i.UNSIGNED_SHORT&&De&&(le=De.RGBA16_EXT),z===i.SHORT&&De&&(le=De.RGBA16_SNORM_EXT),z===i.UNSIGNED_SHORT_4_4_4_4&&(le=i.RGBA4),z===i.UNSIGNED_SHORT_5_5_5_1&&(le=i.RGB5_A1)}return(le===i.R16F||le===i.R32F||le===i.RG16F||le===i.RG32F||le===i.RGBA16F||le===i.RGBA32F)&&e.get("EXT_color_buffer_float"),le}function v(A,M){let z;return A?M===null||M===Ei||M===Pa?z=i.DEPTH24_STENCIL8:M===Wi?z=i.DEPTH32F_STENCIL8:M===Xo&&(z=i.DEPTH24_STENCIL8,dt("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")):M===null||M===Ei||M===Pa?z=i.DEPTH_COMPONENT24:M===Wi?z=i.DEPTH_COMPONENT32F:M===Xo&&(z=i.DEPTH_COMPONENT16),z}function w(A,M){return y(A)===!0||A.isFramebufferTexture&&A.minFilter!==nn&&A.minFilter!==Bt?Math.log2(Math.max(M.width,M.height))+1:A.mipmaps.length>0?A.mipmaps.length:A.isCompressedTexture&&Array.isArray(A.image)?M.mipmaps.length:1}function F(A){let M=new WeakRef(A);n.get(A).__ref=M,m.add(M),x.register(A,M,M)}function P(A){let M=n.get(A).__ref;M!==void 0&&(m.delete(M),x.unregister(M))}function O(A){Y(A.target)}function k(A){L(A.target)}function Y(A){A.removeEventListener("dispose",O),P(A),Q(A),A.isVideoTexture&&h.delete(A),A.isHTMLTexture&&u.delete(A)}function L(A){A.removeEventListener("dispose",k),P(A),ye(A)}function H(){for(let A of m){let M=A.deref();M!==void 0&&(M.isRenderTarget===!0?L(M):Y(M))}m.clear(),u.clear()}function Q(A){let M=n.get(A);if(M.__webglInit===void 0)return;let z=A.source,de=d.get(z);if(de){let $=de[M.__cacheKey];$.usedTimes--,$.usedTimes===0&&Z(A),Object.keys(de).length===0&&d.delete(z)}n.remove(A)}function Z(A){let M=n.get(A);i.deleteTexture(M.__webglTexture);let z=A.source,de=d.get(z);delete de[M.__cacheKey],a.memory.textures--}function ye(A){let M=n.get(A);M.__depthDisposeCallback&&M.__depthDisposeCallback();let z=A.depthTexture;if(z&&z.renderTarget===A&&Y(z),A.isWebGLCubeRenderTarget)for(let $=0;$<6;$++){if(Array.isArray(M.__webglFramebuffer[$]))for(let xe=0;xe<M.__webglFramebuffer[$].length;xe++)i.deleteFramebuffer(M.__webglFramebuffer[$][xe]);else i.deleteFramebuffer(M.__webglFramebuffer[$]);M.__webglDepthbuffer&&i.deleteRenderbuffer(M.__webglDepthbuffer[$])}else{if(Array.isArray(M.__webglFramebuffer))for(let $=0;$<M.__webglFramebuffer.length;$++)i.deleteFramebuffer(M.__webglFramebuffer[$]);else i.deleteFramebuffer(M.__webglFramebuffer);if(M.__webglDepthbuffer&&i.deleteRenderbuffer(M.__webglDepthbuffer),M.__webglMultisampledFramebuffer&&i.deleteFramebuffer(M.__webglMultisampledFramebuffer),M.__webglColorRenderbuffer)for(let $=0;$<M.__webglColorRenderbuffer.length;$++)M.__webglColorRenderbuffer[$]&&i.deleteRenderbuffer(M.__webglColorRenderbuffer[$]);M.__webglDepthRenderbuffer&&i.deleteRenderbuffer(M.__webglDepthRenderbuffer)}let de=A.textures;for(let $=0,xe=de.length;$<xe;$++){let De=n.get(de[$]);De.__webglTexture&&(i.deleteTexture(De.__webglTexture),a.memory.textures--),n.remove(de[$])}n.remove(A)}let q=0;function ae(){q=0}function be(){return q}function He(A){q=A}function et(){let A=q;return A>=s.maxTextures&&dt("WebGLTextures: Trying to use "+(A+1)+" texture units while this GPU supports only "+s.maxTextures),q+=1,A}function te(A){let M=[];return M.push(A.wrapS),M.push(A.wrapT),M.push(A.wrapR||0),M.push(A.magFilter),M.push(A.minFilter),M.push(A.anisotropy),M.push(A.internalFormat),M.push(A.format),M.push(A.type),M.push(A.generateMipmaps),M.push(A.mipmapsAutoUpdate),M.push(A.premultiplyAlpha),M.push(A.flipY),M.push(A.unpackAlignment),M.push(A.colorSpace),M.join()}function Ae(A,M){let z=n.get(A);if(A.isVideoTexture&&Ee(A),A.isRenderTargetTexture===!1&&A.isExternalTexture!==!0&&A.version>0&&z.__version!==A.version){let de=A.image;if(de===null)dt("WebGLRenderer: Texture marked for update but no image data found.");else if(de.complete===!1)dt("WebGLRenderer: Texture marked for update but image is incomplete");else{Ze(z,A,M);return}}else A.isExternalTexture&&(z.__webglTexture=A.sourceTexture?A.sourceTexture:null);t.bindTexture(i.TEXTURE_2D,z.__webglTexture,i.TEXTURE0+M)}function ve(A,M){let z=n.get(A);if(A.isRenderTargetTexture===!1&&A.version>0&&z.__version!==A.version){Ze(z,A,M);return}else A.isExternalTexture&&(z.__webglTexture=A.sourceTexture?A.sourceTexture:null);t.bindTexture(i.TEXTURE_2D_ARRAY,z.__webglTexture,i.TEXTURE0+M)}function Ye(A,M){let z=n.get(A);if(A.isRenderTargetTexture===!1&&A.version>0&&z.__version!==A.version){Ze(z,A,M);return}t.bindTexture(i.TEXTURE_3D,z.__webglTexture,i.TEXTURE0+M)}function N(A,M){let z=n.get(A);if(A.version>0&&z.__version!==A.version){Oe(z,A,M);return}t.bindTexture(i.TEXTURE_CUBE_MAP,z.__webglTexture,i.TEXTURE0+M)}let K={[qn]:i.REPEAT,[Wn]:i.CLAMP_TO_EDGE,[Ao]:i.MIRRORED_REPEAT},ce={[nn]:i.NEAREST,[kh]:i.NEAREST_MIPMAP_NEAREST,[Ca]:i.NEAREST_MIPMAP_LINEAR,[Bt]:i.LINEAR,[qo]:i.LINEAR_MIPMAP_NEAREST,[kn]:i.LINEAR_MIPMAP_LINEAR},he={[Mm]:i.NEVER,[dd]:i.ALWAYS,[Sm]:i.LESS,[Yo]:i.LEQUAL,[wm]:i.EQUAL,[fd]:i.GEQUAL,[Em]:i.GREATER,[Tm]:i.NOTEQUAL};function we(A,M){if(M.type===Wi&&e.has("OES_texture_float_linear")===!1&&(M.magFilter===Bt||M.magFilter===qo||M.magFilter===Ca||M.magFilter===kn||M.minFilter===Bt||M.minFilter===qo||M.minFilter===Ca||M.minFilter===kn)&&dt("WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device."),i.texParameteri(A,i.TEXTURE_WRAP_S,K[M.wrapS]),i.texParameteri(A,i.TEXTURE_WRAP_T,K[M.wrapT]),(A===i.TEXTURE_3D||A===i.TEXTURE_2D_ARRAY)&&i.texParameteri(A,i.TEXTURE_WRAP_R,K[M.wrapR]),i.texParameteri(A,i.TEXTURE_MAG_FILTER,ce[M.magFilter]),i.texParameteri(A,i.TEXTURE_MIN_FILTER,ce[M.minFilter]),M.compareFunction&&(i.texParameteri(A,i.TEXTURE_COMPARE_MODE,i.COMPARE_REF_TO_TEXTURE),i.texParameteri(A,i.TEXTURE_COMPARE_FUNC,he[M.compareFunction])),e.has("EXT_texture_filter_anisotropic")===!0){if(M.magFilter===nn||M.minFilter!==Ca&&M.minFilter!==kn||M.type===Wi&&e.has("OES_texture_float_linear")===!1)return;if(M.anisotropy>1||n.get(M).__currentAnisotropy){let z=e.get("EXT_texture_filter_anisotropic");i.texParameterf(A,z.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(M.anisotropy,s.getMaxAnisotropy())),n.get(M).__currentAnisotropy=M.anisotropy}}}function Je(A,M){let z=!1;A.__webglInit===void 0&&(A.__webglInit=!0,M.addEventListener("dispose",O),F(M));let de=M.source,$=d.get(de);$===void 0&&($={},d.set(de,$));let xe=te(M);if(xe!==A.__cacheKey){$[xe]===void 0&&($[xe]={texture:i.createTexture(),usedTimes:0},a.memory.textures++,z=!0),$[xe].usedTimes++;let De=$[A.__cacheKey];De!==void 0&&($[A.__cacheKey].usedTimes--,De.usedTimes===0&&Z(M)),A.__cacheKey=xe,A.__webglTexture=$[xe].texture}return z}function Ue(A,M,z){return Math.floor(Math.floor(A/z)/M)}function it(A,M,z,de){let xe=A.updateRanges;if(xe.length===0)t.texSubImage2D(i.TEXTURE_2D,0,0,0,M.width,M.height,z,de,M.data);else{xe.sort((D,ee)=>D.start-ee.start);let De=0;for(let D=1;D<xe.length;D++){let ee=xe[De],ie=xe[D],Te=ee.start+ee.count,Se=Ue(ie.start,M.width,4),Be=Ue(ee.start,M.width,4);ie.start<=Te+1&&Se===Be&&Ue(ie.start+ie.count-1,M.width,4)===Se?ee.count=Math.max(ee.count,ie.start+ie.count-ee.start):(++De,xe[De]=ie)}xe.length=De+1;let le=t.getParameter(i.UNPACK_ROW_LENGTH),ue=t.getParameter(i.UNPACK_SKIP_PIXELS),Ce=t.getParameter(i.UNPACK_SKIP_ROWS);t.pixelStorei(i.UNPACK_ROW_LENGTH,M.width);for(let D=0,ee=xe.length;D<ee;D++){let ie=xe[D],Te=Math.floor(ie.start/4),Se=Math.ceil(ie.count/4),Be=Te%M.width,ht=Math.floor(Te/M.width),At=Se,Ne=1;t.pixelStorei(i.UNPACK_SKIP_PIXELS,Be),t.pixelStorei(i.UNPACK_SKIP_ROWS,ht),t.texSubImage2D(i.TEXTURE_2D,0,Be,ht,At,Ne,z,de,M.data)}A.clearUpdateRanges(),t.pixelStorei(i.UNPACK_ROW_LENGTH,le),t.pixelStorei(i.UNPACK_SKIP_PIXELS,ue),t.pixelStorei(i.UNPACK_SKIP_ROWS,Ce)}}function Ze(A,M,z){let de=i.TEXTURE_2D;(M.isDataArrayTexture||M.isCompressedArrayTexture)&&(de=i.TEXTURE_2D_ARRAY),M.isData3DTexture&&(de=i.TEXTURE_3D);let $=Je(A,M),xe=M.source;t.bindTexture(de,A.__webglTexture,i.TEXTURE0+z);let De=n.get(xe);if(xe.version!==De.__version||$===!0){if(t.activeTexture(i.TEXTURE0+z),(typeof ImageBitmap<"u"&&M.image instanceof ImageBitmap)===!1){let Ne=It.getPrimaries(It.workingColorSpace),pt=M.colorSpace===qi?null:It.getPrimaries(M.colorSpace),Tt=M.colorSpace===qi||Ne===pt?i.NONE:i.BROWSER_DEFAULT_WEBGL;t.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,M.flipY),t.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,M.premultiplyAlpha),t.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,Tt)}t.pixelStorei(i.UNPACK_ALIGNMENT,M.unpackAlignment);let ue=b(M.image,!1,s.maxTextureSize);ue=fe(M,ue);let Ce=r.convert(M.format,M.colorSpace),D=r.convert(M.type),ee=T(M.internalFormat,Ce,D,M.normalized,M.colorSpace,M.isVideoTexture);we(de,M);let ie,Te=M.mipmaps,Se=M.isVideoTexture!==!0,Be=De.__version===void 0||$===!0,ht=xe.dataReady,At=w(M,ue);if(M.isDepthTexture)ee=v(M.format===dr,M.type),Be&&(Se?t.texStorage2D(i.TEXTURE_2D,1,ee,ue.width,ue.height):t.texImage2D(i.TEXTURE_2D,0,ee,ue.width,ue.height,0,Ce,D,null));else if(M.isDataTexture)if(Te.length>0){Se&&Be&&t.texStorage2D(i.TEXTURE_2D,At,ee,Te[0].width,Te[0].height);for(let Ne=0,pt=Te.length;Ne<pt;Ne++)ie=Te[Ne],Se?ht&&t.texSubImage2D(i.TEXTURE_2D,Ne,0,0,ie.width,ie.height,Ce,D,ie.data):t.texImage2D(i.TEXTURE_2D,Ne,ee,ie.width,ie.height,0,Ce,D,ie.data);M.generateMipmaps=!1}else Se?(Be&&t.texStorage2D(i.TEXTURE_2D,At,ee,ue.width,ue.height),ht&&it(M,ue,Ce,D)):t.texImage2D(i.TEXTURE_2D,0,ee,ue.width,ue.height,0,Ce,D,ue.data);else if(M.isCompressedTexture)if(M.isCompressedArrayTexture){Se&&Be&&t.texStorage3D(i.TEXTURE_2D_ARRAY,At,ee,Te[0].width,Te[0].height,ue.depth);for(let Ne=0,pt=Te.length;Ne<pt;Ne++)if(ie=Te[Ne],M.format!==bn)if(Ce!==null)if(Se){if(ht)if(M.layerUpdates.size>0){let Tt=wd(ie.width,ie.height,M.format,M.type);for(let Xe of M.layerUpdates){let Kt=ie.data.subarray(Xe*Tt/ie.data.BYTES_PER_ELEMENT,(Xe+1)*Tt/ie.data.BYTES_PER_ELEMENT);t.compressedTexSubImage3D(i.TEXTURE_2D_ARRAY,Ne,0,0,Xe,ie.width,ie.height,1,Ce,Kt)}}else t.compressedTexSubImage3D(i.TEXTURE_2D_ARRAY,Ne,0,0,0,ie.width,ie.height,ue.depth,Ce,ie.data)}else t.compressedTexImage3D(i.TEXTURE_2D_ARRAY,Ne,ee,ie.width,ie.height,ue.depth,0,ie.data,0,0);else dt("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else Se?ht&&t.texSubImage3D(i.TEXTURE_2D_ARRAY,Ne,0,0,0,ie.width,ie.height,ue.depth,Ce,D,ie.data):t.texImage3D(i.TEXTURE_2D_ARRAY,Ne,ee,ie.width,ie.height,ue.depth,0,Ce,D,ie.data);M.layerUpdates.size>0&&M.clearLayerUpdates()}else{Se&&Be&&t.texStorage2D(i.TEXTURE_2D,At,ee,Te[0].width,Te[0].height);for(let Ne=0,pt=Te.length;Ne<pt;Ne++)ie=Te[Ne],M.format!==bn?Ce!==null?Se?ht&&t.compressedTexSubImage2D(i.TEXTURE_2D,Ne,0,0,ie.width,ie.height,Ce,ie.data):t.compressedTexImage2D(i.TEXTURE_2D,Ne,ee,ie.width,ie.height,0,ie.data):dt("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):Se?ht&&t.texSubImage2D(i.TEXTURE_2D,Ne,0,0,ie.width,ie.height,Ce,D,ie.data):t.texImage2D(i.TEXTURE_2D,Ne,ee,ie.width,ie.height,0,Ce,D,ie.data)}else if(M.isDataArrayTexture)if(Se){if(Be&&t.texStorage3D(i.TEXTURE_2D_ARRAY,At,ee,ue.width,ue.height,ue.depth),ht)if(M.layerUpdates.size>0){let Ne=wd(ue.width,ue.height,M.format,M.type);for(let pt of M.layerUpdates){let Tt=ue.data.subarray(pt*Ne/ue.data.BYTES_PER_ELEMENT,(pt+1)*Ne/ue.data.BYTES_PER_ELEMENT);t.texSubImage3D(i.TEXTURE_2D_ARRAY,0,0,0,pt,ue.width,ue.height,1,Ce,D,Tt)}M.clearLayerUpdates()}else t.texSubImage3D(i.TEXTURE_2D_ARRAY,0,0,0,0,ue.width,ue.height,ue.depth,Ce,D,ue.data)}else t.texImage3D(i.TEXTURE_2D_ARRAY,0,ee,ue.width,ue.height,ue.depth,0,Ce,D,ue.data);else if(M.isData3DTexture)Se?(Be&&t.texStorage3D(i.TEXTURE_3D,At,ee,ue.width,ue.height,ue.depth),ht&&t.texSubImage3D(i.TEXTURE_3D,0,0,0,0,ue.width,ue.height,ue.depth,Ce,D,ue.data)):t.texImage3D(i.TEXTURE_3D,0,ee,ue.width,ue.height,ue.depth,0,Ce,D,ue.data);else if(M.isFramebufferTexture){if(Be)if(Se)t.texStorage2D(i.TEXTURE_2D,At,ee,ue.width,ue.height);else{let Ne=ue.width,pt=ue.height;for(let Tt=0;Tt<At;Tt++)t.texImage2D(i.TEXTURE_2D,Tt,ee,Ne,pt,0,Ce,D,null),Ne>>=1,pt>>=1}}else if(M.isHTMLTexture){if("texElementImage2D"in i){let Ne=i.canvas;if(Ne.hasAttribute("layoutsubtree")||Ne.setAttribute("layoutsubtree","true"),ue.parentNode!==Ne){Ne.appendChild(ue),u.add(M),Ne.onpaint=pt=>{let Tt=pt.changedElements;for(let Xe of u)Tt.includes(Xe.image)&&(Xe.needsUpdate=!0)},Ne.requestPaint();return}if(i.texElementImage2D.length===3)i.texElementImage2D(i.TEXTURE_2D,i.RGBA8,ue);else{let Tt=i.RGBA,Xe=i.RGBA,Kt=i.UNSIGNED_BYTE;i.texElementImage2D(i.TEXTURE_2D,0,Tt,Xe,Kt,ue)}i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MIN_FILTER,i.LINEAR),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_S,i.CLAMP_TO_EDGE),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_T,i.CLAMP_TO_EDGE)}}else if(Te.length>0){if(Se&&Be){let Ne=Ie(Te[0]);t.texStorage2D(i.TEXTURE_2D,At,ee,Ne.width,Ne.height)}for(let Ne=0,pt=Te.length;Ne<pt;Ne++)ie=Te[Ne],Se?ht&&t.texSubImage2D(i.TEXTURE_2D,Ne,0,0,Ce,D,ie):t.texImage2D(i.TEXTURE_2D,Ne,ee,Ce,D,ie);M.generateMipmaps=!1}else if(Se){if(Be){let Ne=Ie(ue);t.texStorage2D(i.TEXTURE_2D,At,ee,Ne.width,Ne.height)}ht&&t.texSubImage2D(i.TEXTURE_2D,0,0,0,Ce,D,ue)}else t.texImage2D(i.TEXTURE_2D,0,ee,Ce,D,ue);y(M)&&M.mipmapsAutoUpdate===!0&&_(de),De.__version=xe.version,M.onUpdate&&M.onUpdate(M)}A.__version=M.version}function Oe(A,M,z){if(M.image.length!==6)return;let de=Je(A,M),$=M.source;t.bindTexture(i.TEXTURE_CUBE_MAP,A.__webglTexture,i.TEXTURE0+z);let xe=n.get($);if($.version!==xe.__version||de===!0){t.activeTexture(i.TEXTURE0+z);let De=It.getPrimaries(It.workingColorSpace),le=M.colorSpace===qi?null:It.getPrimaries(M.colorSpace),ue=M.colorSpace===qi||De===le?i.NONE:i.BROWSER_DEFAULT_WEBGL;t.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,M.flipY),t.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,M.premultiplyAlpha),t.pixelStorei(i.UNPACK_ALIGNMENT,M.unpackAlignment),t.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,ue);let Ce=M.isCompressedTexture||M.image[0].isCompressedTexture,D=M.image[0]&&M.image[0].isDataTexture,ee=[];for(let Xe=0;Xe<6;Xe++)!Ce&&!D?ee[Xe]=b(M.image[Xe],!0,s.maxCubemapSize):ee[Xe]=D?M.image[Xe].image:M.image[Xe],ee[Xe]=fe(M,ee[Xe]);let ie=ee[0],Te=r.convert(M.format,M.colorSpace),Se=r.convert(M.type),Be=T(M.internalFormat,Te,Se,M.normalized,M.colorSpace),ht=M.isVideoTexture!==!0,At=xe.__version===void 0||de===!0,Ne=$.dataReady,pt=w(M,ie);we(i.TEXTURE_CUBE_MAP,M);let Tt;if(M.isDepthTexture){if(Be=v(M.format===dr,M.type),At)if(ht)t.texStorage2D(i.TEXTURE_CUBE_MAP,1,Be,ie.width,ie.height);else for(let Xe=0;Xe<6;Xe++)t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+Xe,0,Be,ie.width,ie.height,0,Te,Se,null)}else if(Ce){ht&&At&&t.texStorage2D(i.TEXTURE_CUBE_MAP,pt,Be,ie.width,ie.height);for(let Xe=0;Xe<6;Xe++){Tt=ee[Xe].mipmaps;for(let Kt=0;Kt<Tt.length;Kt++){let An=Tt[Kt];M.format!==bn?Te!==null?ht?Ne&&t.compressedTexSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+Xe,Kt,0,0,An.width,An.height,Te,An.data):t.compressedTexImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+Xe,Kt,Be,An.width,An.height,0,An.data):dt("WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()"):ht?Ne&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+Xe,Kt,0,0,An.width,An.height,Te,Se,An.data):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+Xe,Kt,Be,An.width,An.height,0,Te,Se,An.data)}}}else{if(Tt=M.mipmaps,ht&&At){Tt.length>0&&pt++;let Xe=Ie(ee[0]);t.texStorage2D(i.TEXTURE_CUBE_MAP,pt,Be,Xe.width,Xe.height)}for(let Xe=0;Xe<6;Xe++)if(D){ht?Ne&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+Xe,0,0,0,ee[Xe].width,ee[Xe].height,Te,Se,ee[Xe].data):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+Xe,0,Be,ee[Xe].width,ee[Xe].height,0,Te,Se,ee[Xe].data);for(let Kt=0;Kt<Tt.length;Kt++){let rs=Tt[Kt].image[Xe].image;ht?Ne&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+Xe,Kt+1,0,0,rs.width,rs.height,Te,Se,rs.data):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+Xe,Kt+1,Be,rs.width,rs.height,0,Te,Se,rs.data)}}else{ht?Ne&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+Xe,0,0,0,Te,Se,ee[Xe]):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+Xe,0,Be,Te,Se,ee[Xe]);for(let Kt=0;Kt<Tt.length;Kt++){let An=Tt[Kt];ht?Ne&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+Xe,Kt+1,0,0,Te,Se,An.image[Xe]):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+Xe,Kt+1,Be,Te,Se,An.image[Xe])}}}y(M)&&M.mipmapsAutoUpdate===!0&&_(i.TEXTURE_CUBE_MAP),xe.__version=$.version,M.onUpdate&&M.onUpdate(M)}A.__version=M.version}function lt(A,M,z,de,$,xe){let De=r.convert(z.format,z.colorSpace),le=r.convert(z.type),ue=T(z.internalFormat,De,le,z.normalized,z.colorSpace),Ce=n.get(M),D=n.get(z);if(D.__renderTarget=M,!Ce.__hasExternalTextures){let ee=Math.max(1,M.width>>xe),ie=Math.max(1,M.height>>xe);$===i.TEXTURE_3D||$===i.TEXTURE_2D_ARRAY?t.texImage3D($,xe,ue,ee,ie,M.depth,0,De,le,null):t.texImage2D($,xe,ue,ee,ie,0,De,le,null)}t.bindFramebuffer(i.FRAMEBUFFER,A),V(M)?o.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,de,$,D.__webglTexture,0,Me(M)):($===i.TEXTURE_2D||$>=i.TEXTURE_CUBE_MAP_POSITIVE_X&&$<=i.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&i.framebufferTexture2D(i.FRAMEBUFFER,de,$,D.__webglTexture,xe),t.bindFramebuffer(i.FRAMEBUFFER,null)}function ot(A,M,z){if(i.bindRenderbuffer(i.RENDERBUFFER,A),M.depthBuffer){let de=M.depthTexture,$=de&&de.isDepthTexture?de.type:null,xe=v(M.stencilBuffer,$),De=M.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT;V(M)?o.renderbufferStorageMultisampleEXT(i.RENDERBUFFER,Me(M),xe,M.width,M.height):z?i.renderbufferStorageMultisample(i.RENDERBUFFER,Me(M),xe,M.width,M.height):i.renderbufferStorage(i.RENDERBUFFER,xe,M.width,M.height),i.framebufferRenderbuffer(i.FRAMEBUFFER,De,i.RENDERBUFFER,A)}else{let de=M.textures;for(let $=0;$<de.length;$++){let xe=de[$],De=r.convert(xe.format,xe.colorSpace),le=r.convert(xe.type),ue=T(xe.internalFormat,De,le,xe.normalized,xe.colorSpace);V(M)?o.renderbufferStorageMultisampleEXT(i.RENDERBUFFER,Me(M),ue,M.width,M.height):z?i.renderbufferStorageMultisample(i.RENDERBUFFER,Me(M),ue,M.width,M.height):i.renderbufferStorage(i.RENDERBUFFER,ue,M.width,M.height)}}i.bindRenderbuffer(i.RENDERBUFFER,null)}function yt(A,M,z){let de=M.isWebGLCubeRenderTarget===!0;if(t.bindFramebuffer(i.FRAMEBUFFER,A),!(M.depthTexture&&M.depthTexture.isDepthTexture))throw new Error("THREE.WebGLTextures: renderTarget.depthTexture must be an instance of THREE.DepthTexture.");let $=n.get(M.depthTexture);$.__renderTarget=M;let xe=de?M.depthTexture.image[0]:M.depthTexture.image;(!$.__webglTexture||xe.width!==M.width||xe.height!==M.height)&&(xe.width=M.width,xe.height=M.height,M.depthTexture.needsUpdate=!0),de?N(M.depthTexture,0):Ae(M.depthTexture,0);let De=$.__webglTexture,le=Me(M),ue=de?i.TEXTURE_CUBE_MAP_POSITIVE_X+z:i.TEXTURE_2D,Ce=M.depthTexture.format===dr?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT;if(M.depthTexture.format===sr)V(M)?o.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,Ce,ue,De,0,le):i.framebufferTexture2D(i.FRAMEBUFFER,Ce,ue,De,0);else if(M.depthTexture.format===dr)V(M)?o.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,Ce,ue,De,0,le):i.framebufferTexture2D(i.FRAMEBUFFER,Ce,ue,De,0);else throw new Error("THREE.WebGLTextures: Unknown depthTexture format.")}function X(A){let M=n.get(A),z=A.isWebGLCubeRenderTarget===!0;if(M.__boundDepthTexture!==A.depthTexture){let de=A.depthTexture;if(M.__depthDisposeCallback&&M.__depthDisposeCallback(),de){let $=()=>{delete M.__boundDepthTexture,delete M.__depthDisposeCallback,de.removeEventListener("dispose",$)};de.addEventListener("dispose",$),M.__depthDisposeCallback=$}M.__boundDepthTexture=de}if(A.depthTexture&&!M.__autoAllocateDepthBuffer)if(z)for(let de=0;de<6;de++)yt(M.__webglFramebuffer[de],A,de);else A.texture.mipmaps.length>0?yt(M.__webglFramebuffer[0],A,0):yt(M.__webglFramebuffer,A,0);else if(z){M.__webglDepthbuffer=[];for(let de=0;de<6;de++)if(t.bindFramebuffer(i.FRAMEBUFFER,M.__webglFramebuffer[de]),M.__webglDepthbuffer[de]===void 0)M.__webglDepthbuffer[de]=i.createRenderbuffer(),ot(M.__webglDepthbuffer[de],A,!1);else{let $=A.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,xe=M.__webglDepthbuffer[de];i.bindRenderbuffer(i.RENDERBUFFER,xe),i.framebufferRenderbuffer(i.FRAMEBUFFER,$,i.RENDERBUFFER,xe)}}else if(A.texture.mipmaps.length>0?t.bindFramebuffer(i.FRAMEBUFFER,M.__webglFramebuffer[0]):t.bindFramebuffer(i.FRAMEBUFFER,M.__webglFramebuffer),M.__webglDepthbuffer===void 0)M.__webglDepthbuffer=i.createRenderbuffer(),ot(M.__webglDepthbuffer,A,!1);else{let $=A.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,xe=M.__webglDepthbuffer;i.bindRenderbuffer(i.RENDERBUFFER,xe),i.framebufferRenderbuffer(i.FRAMEBUFFER,$,i.RENDERBUFFER,xe)}t.bindFramebuffer(i.FRAMEBUFFER,null)}function I(A,M,z){let de=n.get(A);M!==void 0&&lt(de.__webglFramebuffer,A,A.texture,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,0),z!==void 0&&X(A)}function pe(A){let M=A.texture,z=n.get(A),de=n.get(M);A.addEventListener("dispose",k),F(A);let $=A.textures,xe=A.isWebGLCubeRenderTarget===!0,De=$.length>1;if(De||(de.__webglTexture===void 0&&(de.__webglTexture=i.createTexture()),de.__version=M.version,a.memory.textures++),xe){z.__webglFramebuffer=[];for(let le=0;le<6;le++)if(M.mipmaps.length>0){z.__webglFramebuffer[le]=[];for(let ue=0;ue<M.mipmaps.length;ue++)z.__webglFramebuffer[le][ue]=i.createFramebuffer()}else z.__webglFramebuffer[le]=i.createFramebuffer()}else{if(M.mipmaps.length>0){z.__webglFramebuffer=[];for(let le=0;le<M.mipmaps.length;le++)z.__webglFramebuffer[le]=i.createFramebuffer()}else z.__webglFramebuffer=i.createFramebuffer();if(De)for(let le=0,ue=$.length;le<ue;le++){let Ce=n.get($[le]);Ce.__webglTexture===void 0&&(Ce.__webglTexture=i.createTexture(),a.memory.textures++)}if(A.samples>0&&V(A)===!1){z.__webglMultisampledFramebuffer=i.createFramebuffer(),z.__webglColorRenderbuffer=[],t.bindFramebuffer(i.FRAMEBUFFER,z.__webglMultisampledFramebuffer);for(let le=0;le<$.length;le++){let ue=$[le];z.__webglColorRenderbuffer[le]=i.createRenderbuffer(),i.bindRenderbuffer(i.RENDERBUFFER,z.__webglColorRenderbuffer[le]);let Ce=r.convert(ue.format,ue.colorSpace),D=r.convert(ue.type),ee=T(ue.internalFormat,Ce,D,ue.normalized,ue.colorSpace,A.isXRRenderTarget===!0),ie=Me(A);i.renderbufferStorageMultisample(i.RENDERBUFFER,ie,ee,A.width,A.height),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+le,i.RENDERBUFFER,z.__webglColorRenderbuffer[le])}i.bindRenderbuffer(i.RENDERBUFFER,null),A.depthBuffer&&(z.__webglDepthRenderbuffer=i.createRenderbuffer(),ot(z.__webglDepthRenderbuffer,A,!0)),t.bindFramebuffer(i.FRAMEBUFFER,null)}}if(xe){t.bindTexture(i.TEXTURE_CUBE_MAP,de.__webglTexture),we(i.TEXTURE_CUBE_MAP,M);for(let le=0;le<6;le++)if(M.mipmaps.length>0)for(let ue=0;ue<M.mipmaps.length;ue++)lt(z.__webglFramebuffer[le][ue],A,M,i.COLOR_ATTACHMENT0,i.TEXTURE_CUBE_MAP_POSITIVE_X+le,ue);else lt(z.__webglFramebuffer[le],A,M,i.COLOR_ATTACHMENT0,i.TEXTURE_CUBE_MAP_POSITIVE_X+le,0);y(M)?_(i.TEXTURE_CUBE_MAP):M.mipmaps.length>0&&i.texParameteri(i.TEXTURE_CUBE_MAP,i.TEXTURE_MAX_LEVEL,M.mipmaps.length-1),t.unbindTexture()}else if(De){for(let le=0,ue=$.length;le<ue;le++){let Ce=$[le],D=n.get(Ce),ee=i.TEXTURE_2D;(A.isWebGL3DRenderTarget||A.isWebGLArrayRenderTarget)&&(ee=A.isWebGL3DRenderTarget?i.TEXTURE_3D:i.TEXTURE_2D_ARRAY),t.bindTexture(ee,D.__webglTexture),we(ee,Ce),lt(z.__webglFramebuffer,A,Ce,i.COLOR_ATTACHMENT0+le,ee,0),y(Ce)&&_(ee)}t.unbindTexture()}else{let le=i.TEXTURE_2D;if((A.isWebGL3DRenderTarget||A.isWebGLArrayRenderTarget)&&(le=A.isWebGL3DRenderTarget?i.TEXTURE_3D:i.TEXTURE_2D_ARRAY),t.bindTexture(le,de.__webglTexture),we(le,M),M.mipmaps.length>0)for(let ue=0;ue<M.mipmaps.length;ue++)lt(z.__webglFramebuffer[ue],A,M,i.COLOR_ATTACHMENT0,le,ue);else lt(z.__webglFramebuffer,A,M,i.COLOR_ATTACHMENT0,le,0);y(M)?_(le):M.mipmaps.length>0&&i.texParameteri(le,i.TEXTURE_MAX_LEVEL,M.mipmaps.length-1),t.unbindTexture()}A.depthBuffer&&X(A)}function C(A){let M=A.textures;for(let z=0,de=M.length;z<de;z++){let $=M[z];if(y($)&&$.mipmapsAutoUpdate===!0){let xe=S(A),De=n.get($).__webglTexture;t.bindTexture(xe,De),_(xe),t.unbindTexture()}}}let Fe=[];function Le(A){if(A.samples>0){if(V(A)===!1){let M=A.textures,z=A.width,de=A.height,$=i.COLOR_BUFFER_BIT,xe=A.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,De=n.get(A),le=M.length>1;if(le)for(let Ce=0;Ce<M.length;Ce++)t.bindFramebuffer(i.FRAMEBUFFER,De.__webglMultisampledFramebuffer),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+Ce,i.RENDERBUFFER,null),t.bindFramebuffer(i.FRAMEBUFFER,De.__webglFramebuffer),i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0+Ce,i.TEXTURE_2D,null,0);t.bindFramebuffer(i.READ_FRAMEBUFFER,De.__webglMultisampledFramebuffer),A.texture.mipmaps.length>0?t.bindFramebuffer(i.DRAW_FRAMEBUFFER,De.__webglFramebuffer[0]):t.bindFramebuffer(i.DRAW_FRAMEBUFFER,De.__webglFramebuffer);for(let Ce=0;Ce<M.length;Ce++){if(A.resolveDepthBuffer&&(A.depthBuffer&&($|=i.DEPTH_BUFFER_BIT),A.stencilBuffer&&A.resolveStencilBuffer&&($|=i.STENCIL_BUFFER_BIT)),le){i.framebufferRenderbuffer(i.READ_FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.RENDERBUFFER,De.__webglColorRenderbuffer[Ce]);let D=n.get(M[Ce]).__webglTexture;i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,D,0)}i.blitFramebuffer(0,0,z,de,0,0,z,de,$,i.NEAREST),c===!0&&(Fe.length=0,Fe.push(i.COLOR_ATTACHMENT0+Ce),A.depthBuffer&&A.storeMultisampledDepthBuffer===!1&&Fe.push(xe),i.invalidateFramebuffer(i.READ_FRAMEBUFFER,Fe))}if(t.bindFramebuffer(i.READ_FRAMEBUFFER,null),t.bindFramebuffer(i.DRAW_FRAMEBUFFER,null),le)for(let Ce=0;Ce<M.length;Ce++){t.bindFramebuffer(i.FRAMEBUFFER,De.__webglMultisampledFramebuffer),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+Ce,i.RENDERBUFFER,De.__webglColorRenderbuffer[Ce]);let D=n.get(M[Ce]).__webglTexture;t.bindFramebuffer(i.FRAMEBUFFER,De.__webglFramebuffer),i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0+Ce,i.TEXTURE_2D,D,0)}t.bindFramebuffer(i.DRAW_FRAMEBUFFER,De.__webglMultisampledFramebuffer)}else if(A.depthBuffer&&A.storeMultisampledDepthBuffer===!1&&c){let M=A.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT;i.invalidateFramebuffer(i.DRAW_FRAMEBUFFER,[M])}}}function Me(A){return Math.min(s.maxSamples,A.samples)}function V(A){let M=n.get(A);return A.samples>0&&e.has("WEBGL_multisampled_render_to_texture")===!0&&M.__useRenderToTexture!==!1}function Ee(A){let M=a.render.frame;h.get(A)!==M&&(h.set(A,M),A.update())}function fe(A,M){let z=A.colorSpace,de=A.format,$=A.type;return A.isCompressedTexture===!0||A.isVideoTexture===!0||z!==Qn&&z!==qi&&(It.getTransfer(z)===Yt?(de!==bn||$!==li)&&dt("WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType."):wt("WebGLTextures: Unsupported texture color space:",z)),M}function Ie(A){return typeof HTMLImageElement<"u"&&A instanceof HTMLImageElement?(l.width=A.naturalWidth||A.width,l.height=A.naturalHeight||A.height):typeof VideoFrame<"u"&&A instanceof VideoFrame?(l.width=A.displayWidth,l.height=A.displayHeight):(l.width=A.width,l.height=A.height),l}this.allocateTextureUnit=et,this.resetTextureUnits=ae,this.getTextureUnits=be,this.setTextureUnits=He,this.setTexture2D=Ae,this.setTexture2DArray=ve,this.setTexture3D=Ye,this.setTextureCube=N,this.rebindTextures=I,this.setupRenderTarget=pe,this.updateRenderTargetMipmap=C,this.updateMultisampleRenderTarget=Le,this.setupDepthRenderbuffer=X,this.setupFrameBufferTexture=lt,this.useMultisampledRTT=V,this.dispose=H}function Jy(i,e){function t(n,s=qi){let r,a=It.getTransfer(s);if(n===li)return i.UNSIGNED_BYTE;if(n===Hh)return i.UNSIGNED_SHORT_4_4_4_4;if(n===Gh)return i.UNSIGNED_SHORT_5_5_5_1;if(n===od)return i.UNSIGNED_INT_5_9_9_9_REV;if(n===cd)return i.UNSIGNED_INT_10F_11F_11F_REV;if(n===rd)return i.BYTE;if(n===ad)return i.SHORT;if(n===Xo)return i.UNSIGNED_SHORT;if(n===zh)return i.INT;if(n===Ei)return i.UNSIGNED_INT;if(n===Wi)return i.FLOAT;if(n===hi)return i.HALF_FLOAT;if(n===ld)return i.ALPHA;if(n===hd)return i.RGB;if(n===bn)return i.RGBA;if(n===sr)return i.DEPTH_COMPONENT;if(n===dr)return i.DEPTH_STENCIL;if(n===jo)return i.RED;if(n===Vh)return i.RED_INTEGER;if(n===Gr)return i.RG;if(n===Wh)return i.RG_INTEGER;if(n===qh)return i.RGBA_INTEGER;if(n===Kc||n===Yc||n===Jc||n===Zc)if(a===Yt)if(r=e.get("WEBGL_compressed_texture_s3tc_srgb"),r!==null){if(n===Kc)return r.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(n===Yc)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(n===Jc)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(n===Zc)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(r=e.get("WEBGL_compressed_texture_s3tc"),r!==null){if(n===Kc)return r.COMPRESSED_RGB_S3TC_DXT1_EXT;if(n===Yc)return r.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(n===Jc)return r.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(n===Zc)return r.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(n===Xh||n===jh||n===Kh||n===Yh)if(r=e.get("WEBGL_compressed_texture_pvrtc"),r!==null){if(n===Xh)return r.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(n===jh)return r.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(n===Kh)return r.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(n===Yh)return r.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(n===Jh||n===Zh||n===$h||n===Qh||n===eu||n===$c||n===tu)if(r=e.get("WEBGL_compressed_texture_etc"),r!==null){if(n===Jh||n===Zh)return a===Yt?r.COMPRESSED_SRGB8_ETC2:r.COMPRESSED_RGB8_ETC2;if(n===$h)return a===Yt?r.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:r.COMPRESSED_RGBA8_ETC2_EAC;if(n===Qh)return r.COMPRESSED_R11_EAC;if(n===eu)return r.COMPRESSED_SIGNED_R11_EAC;if(n===$c)return r.COMPRESSED_RG11_EAC;if(n===tu)return r.COMPRESSED_SIGNED_RG11_EAC}else return null;if(n===nu||n===iu||n===su||n===ru||n===au||n===ou||n===cu||n===lu||n===hu||n===uu||n===fu||n===du||n===pu||n===mu)if(r=e.get("WEBGL_compressed_texture_astc"),r!==null){if(n===nu)return a===Yt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:r.COMPRESSED_RGBA_ASTC_4x4_KHR;if(n===iu)return a===Yt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:r.COMPRESSED_RGBA_ASTC_5x4_KHR;if(n===su)return a===Yt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:r.COMPRESSED_RGBA_ASTC_5x5_KHR;if(n===ru)return a===Yt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:r.COMPRESSED_RGBA_ASTC_6x5_KHR;if(n===au)return a===Yt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:r.COMPRESSED_RGBA_ASTC_6x6_KHR;if(n===ou)return a===Yt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:r.COMPRESSED_RGBA_ASTC_8x5_KHR;if(n===cu)return a===Yt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:r.COMPRESSED_RGBA_ASTC_8x6_KHR;if(n===lu)return a===Yt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:r.COMPRESSED_RGBA_ASTC_8x8_KHR;if(n===hu)return a===Yt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:r.COMPRESSED_RGBA_ASTC_10x5_KHR;if(n===uu)return a===Yt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:r.COMPRESSED_RGBA_ASTC_10x6_KHR;if(n===fu)return a===Yt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:r.COMPRESSED_RGBA_ASTC_10x8_KHR;if(n===du)return a===Yt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:r.COMPRESSED_RGBA_ASTC_10x10_KHR;if(n===pu)return a===Yt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:r.COMPRESSED_RGBA_ASTC_12x10_KHR;if(n===mu)return a===Yt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:r.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(n===gu||n===bu||n===xu)if(r=e.get("EXT_texture_compression_bptc"),r!==null){if(n===gu)return a===Yt?r.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:r.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(n===bu)return r.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(n===xu)return r.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(n===vu||n===_u||n===Qc||n===yu)if(r=e.get("EXT_texture_compression_rgtc"),r!==null){if(n===vu)return r.COMPRESSED_RED_RGTC1_EXT;if(n===_u)return r.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(n===Qc)return r.COMPRESSED_RED_GREEN_RGTC2_EXT;if(n===yu)return r.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;return n===Pa?i.UNSIGNED_INT_24_8:i[n]!==void 0?i[n]:null}return{convert:t}}var Zy=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,$y=`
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

}`,Ld=class{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(e,t){if(this.texture===null){let n=new kc(e.texture);(e.depthNear!==t.depthNear||e.depthFar!==t.depthFar)&&(this.depthNear=e.depthNear,this.depthFar=e.depthFar),this.texture=n}}getMesh(e){if(this.texture!==null&&this.mesh===null){let t=e.cameras[0].viewport,n=new on({vertexShader:Zy,fragmentShader:$y,uniforms:{depthColor:{value:this.texture},depthWidth:{value:t.z},depthHeight:{value:t.w}}});this.mesh=new kt(new As(20,20),n)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}},Fd=class extends Es{constructor(e,t){super();let n=this,s=null,r=1,a=null,o="local-floor",c=1,l=null,h=null,u=null,f=null,d=null,m=null,x=typeof XRWebGLBinding<"u",g=new Ld,p={},b=t.getContextAttributes(),y=null,_=null,S=[],T=[],v=new ut,w=null,F=null,P=new Pn;P.viewport=new Pt;let O=new Pn;O.viewport=new Pt;let k=[P,O],Y=new Uh,L=null,H=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(te){let Ae=S[te];return Ae===void 0&&(Ae=new Do,S[te]=Ae),Ae.getTargetRaySpace()},this.getControllerGrip=function(te){let Ae=S[te];return Ae===void 0&&(Ae=new Do,S[te]=Ae),Ae.getGripSpace()},this.getHand=function(te){let Ae=S[te];return Ae===void 0&&(Ae=new Do,S[te]=Ae),Ae.getHandSpace()};function Q(te){let Ae=T.indexOf(te.inputSource);if(Ae===-1)return;let ve=S[Ae];ve!==void 0&&(ve.update(te.inputSource,te.frame,l||a),ve.dispatchEvent({type:te.type,data:te.inputSource}))}function Z(){s.removeEventListener("select",Q),s.removeEventListener("selectstart",Q),s.removeEventListener("selectend",Q),s.removeEventListener("squeeze",Q),s.removeEventListener("squeezestart",Q),s.removeEventListener("squeezeend",Q),s.removeEventListener("end",Z),s.removeEventListener("inputsourceschange",ye);for(let te=0;te<S.length;te++){let Ae=T[te];Ae!==null&&(T[te]=null,S[te].disconnect(Ae))}L=null,H=null,g.reset();for(let te in p)delete p[te];if(e.setRenderTarget(y),d=null,f=null,u=null,s=null,_=null,et.stop(),n.isPresenting=!1,e.setPixelRatio(w),e.setSize(v.width,v.height,!1),F!==null){let te=F.camera;te.fov=F.fov,te.zoom=F.zoom,te.updateProjectionMatrix(),F=null}n.dispatchEvent({type:"sessionend"})}this.setFramebufferScaleFactor=function(te){r=te,n.isPresenting===!0&&dt("WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function(te){o=te,n.isPresenting===!0&&dt("WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return l||a},this.setReferenceSpace=function(te){l=te},this.getBaseLayer=function(){return f!==null?f:d},this.getBinding=function(){return u===null&&x&&(u=new XRWebGLBinding(s,t)),u},this.getFrame=function(){return m},this.getSession=function(){return s},this.setSession=async function(te){if(s=te,s!==null){if(y=e.getRenderTarget(),s.addEventListener("select",Q),s.addEventListener("selectstart",Q),s.addEventListener("selectend",Q),s.addEventListener("squeeze",Q),s.addEventListener("squeezestart",Q),s.addEventListener("squeezeend",Q),s.addEventListener("end",Z),s.addEventListener("inputsourceschange",ye),b.xrCompatible!==!0&&await t.makeXRCompatible(),w=e.getPixelRatio(),e.getSize(v),x&&"createProjectionLayer"in XRWebGLBinding.prototype){let ve=null,Ye=null,N=null;b.depth&&(N=b.stencil?t.DEPTH24_STENCIL8:t.DEPTH_COMPONENT24,ve=b.stencil?dr:sr,Ye=b.stencil?Pa:Ei);let K={colorFormat:t.RGBA8,depthFormat:N,scaleFactor:r};u=this.getBinding(),f=u.createProjectionLayer(K),s.updateRenderState({layers:[f]}),e.setPixelRatio(1),e.setSize(f.textureWidth,f.textureHeight,!1),_=new rn(f.textureWidth,f.textureHeight,{format:bn,type:li,depthTexture:new Pi(f.textureWidth,f.textureHeight,Ye,void 0,void 0,void 0,void 0,void 0,void 0,ve),stencilBuffer:b.stencil,colorSpace:e.outputColorSpace,samples:b.antialias?4:0,resolveDepthBuffer:f.ignoreDepthValues===!1,resolveStencilBuffer:f.ignoreDepthValues===!1,storeMultisampledDepthBuffer:f.ignoreDepthValues===!1,storeMultisampledStencilBuffer:f.ignoreDepthValues===!1})}else{let ve={antialias:b.antialias,alpha:!0,depth:b.depth,stencil:b.stencil,framebufferScaleFactor:r};d=new XRWebGLLayer(s,t,ve),s.updateRenderState({baseLayer:d}),e.setPixelRatio(1),e.setSize(d.framebufferWidth,d.framebufferHeight,!1),_=new rn(d.framebufferWidth,d.framebufferHeight,{format:bn,type:li,colorSpace:e.outputColorSpace,stencilBuffer:b.stencil,resolveDepthBuffer:d.ignoreDepthValues===!1,resolveStencilBuffer:d.ignoreDepthValues===!1,storeMultisampledDepthBuffer:d.ignoreDepthValues===!1,storeMultisampledStencilBuffer:d.ignoreDepthValues===!1})}_.isXRRenderTarget=!0,this.setFoveation(c),l=null,a=await s.requestReferenceSpace(o),et.setContext(s),et.start(),n.isPresenting=!0,n.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(s!==null)return s.environmentBlendMode},this.getDepthTexture=function(){return g.getDepthTexture()};function ye(te){for(let Ae=0;Ae<te.removed.length;Ae++){let ve=te.removed[Ae],Ye=T.indexOf(ve);Ye>=0&&(T[Ye]=null,S[Ye].disconnect(ve))}for(let Ae=0;Ae<te.added.length;Ae++){let ve=te.added[Ae],Ye=T.indexOf(ve);if(Ye===-1){for(let K=0;K<S.length;K++)if(K>=T.length){T.push(ve),Ye=K;break}else if(T[K]===null){T[K]=ve,Ye=K;break}if(Ye===-1)break}let N=S[Ye];N&&N.connect(ve)}}function q(te,Ae){Ae===null?te.matrixWorld.copy(te.matrix):te.matrixWorld.multiplyMatrices(Ae.matrixWorld,te.matrix),te.matrixWorldInverse.copy(te.matrixWorld).invert()}this.updateCamera=function(te){if(s===null)return;let Ae=te.near,ve=te.far;g.texture!==null&&(g.depthNear>0&&(Ae=g.depthNear),g.depthFar>0&&(ve=g.depthFar)),Y.near=O.near=P.near=Ae,Y.far=O.far=P.far=ve,(L!==Y.near||H!==Y.far)&&(s.updateRenderState({depthNear:Y.near,depthFar:Y.far}),L=Y.near,H=Y.far),Y.layers.mask=te.layers.mask|6,P.layers.mask=Y.layers.mask&-5,O.layers.mask=Y.layers.mask&-3;let Ye=te.parent,N=Y.cameras;q(Y,Ye);for(let K=0;K<N.length;K++)q(N[K],Ye);Y.projectionMatrix.copy(P.projectionMatrix),Y.projectionMatrixInverse.copy(P.projectionMatrixInverse),F===null&&te.isPerspectiveCamera&&(F={camera:te,fov:te.fov,zoom:te.zoom}),ae(te,Y,Ye)};function ae(te,Ae,ve){ve===null?te.matrix.copy(Ae.matrixWorld):(te.matrix.copy(ve.matrixWorld),te.matrix.invert(),te.matrix.multiply(Ae.matrixWorld)),te.matrix.decompose(te.position,te.quaternion,te.scale),te.updateMatrixWorld(!0),te.projectionMatrix.copy(Ae.projectionMatrix),te.projectionMatrixInverse.copy(Ae.projectionMatrixInverse),te.isPerspectiveCamera&&(te.fov=ba*2*Math.atan(1/te.projectionMatrix.elements[5]),te.zoom=1)}this.getCamera=function(){return Y},this.getFoveation=function(){if(!(f===null&&d===null))return c},this.setFoveation=function(te){c=te,f!==null&&(f.fixedFoveation=te),d!==null&&d.fixedFoveation!==void 0&&(d.fixedFoveation=te)},this.hasDepthSensing=function(){return g.texture!==null},this.getDepthSensingMesh=function(){return g.getMesh(Y)},this.getCameraTexture=function(te){return p[te]};let be=null;function He(te,Ae){if(h=Ae.getViewerPose(l||a),m=Ae,h!==null){let ve=h.views;d!==null&&(e.setRenderTargetFramebuffer(_,d.framebuffer),e.setRenderTarget(_));let Ye=!1;ve.length!==Y.cameras.length&&(Y.cameras.length=0,Ye=!0);for(let he=0;he<ve.length;he++){let we=ve[he],Je=null;if(d!==null)Je=d.getViewport(we);else{let it=u.getViewSubImage(f,we);Je=it.viewport,he===0&&(e.setRenderTargetTextures(_,it.colorTexture,it.depthStencilTexture),e.setRenderTarget(_))}let Ue=k[he];Ue===void 0&&(Ue=new Pn,Ue.layers.enable(he),Ue.viewport=new Pt,k[he]=Ue),Ue.matrix.fromArray(we.transform.matrix),Ue.matrix.decompose(Ue.position,Ue.quaternion,Ue.scale),Ue.projectionMatrix.fromArray(we.projectionMatrix),Ue.projectionMatrixInverse.copy(Ue.projectionMatrix).invert(),Ue.viewport.set(Je.x,Je.y,Je.width,Je.height),he===0&&(Y.matrix.copy(Ue.matrix),Y.matrix.decompose(Y.position,Y.quaternion,Y.scale)),Ye===!0&&Y.cameras.push(Ue)}let N=s.enabledFeatures;if(N&&N.includes("depth-sensing")&&s.depthUsage=="gpu-optimized"&&x){u=n.getBinding();let he=u.getDepthInformation(ve[0]);he&&he.isValid&&he.texture&&g.init(he,s.renderState)}if(N&&N.includes("camera-access")&&x){e.state.unbindTexture(),u=n.getBinding();for(let he=0;he<ve.length;he++){let we=ve[he].camera;if(we){let Je=p[we];Je||(Je=new kc,p[we]=Je);let Ue=u.getCameraImage(we);Je.sourceTexture=Ue}}}}for(let ve=0;ve<S.length;ve++){let Ye=T[ve],N=S[ve];Ye!==null&&N!==void 0&&N.update(Ye,Ae,l||a)}be&&be(te,Ae),Ae.detectedPlanes&&n.dispatchEvent({type:"planesdetected",data:Ae}),m=null}let et=new ig;et.setAnimationLoop(He),this.setAnimationLoop=function(te){be=te},this.dispose=function(){}}},Qy=new $e,dg=new Mt;dg.set(-1,0,0,0,1,0,0,0,1);function eM(i,e){function t(g,p){g.matrixAutoUpdate===!0&&g.updateMatrix(),p.value.copy(g.matrix)}function n(g,p){p.color.getRGB(g.fogColor.value,yd(i)),p.isFog?(g.fogNear.value=p.near,g.fogFar.value=p.far):p.isFogExp2&&(g.fogDensity.value=p.density)}function s(g,p,b,y,_){p.isNodeMaterial?p.uniformsNeedUpdate=!1:p.isMeshBasicMaterial?r(g,p):p.isMeshLambertMaterial?(r(g,p),p.envMap&&(g.envMapIntensity.value=p.envMapIntensity)):p.isMeshToonMaterial?(r(g,p),u(g,p)):p.isMeshPhongMaterial?(r(g,p),h(g,p),p.envMap&&(g.envMapIntensity.value=p.envMapIntensity)):p.isMeshStandardMaterial?(r(g,p),f(g,p),p.isMeshPhysicalMaterial&&d(g,p,_)):p.isMeshMatcapMaterial?(r(g,p),m(g,p)):p.isMeshDepthMaterial?r(g,p):p.isMeshDistanceMaterial?(r(g,p),x(g,p)):p.isMeshNormalMaterial?r(g,p):p.isLineBasicMaterial?(a(g,p),p.isLineDashedMaterial&&o(g,p)):p.isPointsMaterial?c(g,p,b,y):p.isSpriteMaterial?l(g,p):p.isShadowMaterial?(g.color.value.copy(p.color),g.opacity.value=p.opacity):p.isShaderMaterial&&(p.uniformsNeedUpdate=!1)}function r(g,p){g.opacity.value=p.opacity,p.color&&g.diffuse.value.copy(p.color),p.emissive&&g.emissive.value.copy(p.emissive).multiplyScalar(p.emissiveIntensity),p.map&&(g.map.value=p.map,t(p.map,g.mapTransform)),p.alphaMap&&(g.alphaMap.value=p.alphaMap,t(p.alphaMap,g.alphaMapTransform)),p.bumpMap&&(g.bumpMap.value=p.bumpMap,t(p.bumpMap,g.bumpMapTransform),g.bumpScale.value=p.bumpScale,p.side===ti&&(g.bumpScale.value*=-1)),p.normalMap&&(g.normalMap.value=p.normalMap,t(p.normalMap,g.normalMapTransform),g.normalScale.value.copy(p.normalScale),p.side===ti&&g.normalScale.value.negate()),p.displacementMap&&(g.displacementMap.value=p.displacementMap,t(p.displacementMap,g.displacementMapTransform),g.displacementScale.value=p.displacementScale,g.displacementBias.value=p.displacementBias),p.emissiveMap&&(g.emissiveMap.value=p.emissiveMap,t(p.emissiveMap,g.emissiveMapTransform)),p.specularMap&&(g.specularMap.value=p.specularMap,t(p.specularMap,g.specularMapTransform)),p.alphaTest>0&&(g.alphaTest.value=p.alphaTest);let b=e.get(p),y=b.envMap,_=b.envMapRotation;y&&(g.envMap.value=y,g.envMapRotation.value.setFromMatrix4(Qy.makeRotationFromEuler(_)).transpose(),y.isCubeTexture&&y.isRenderTargetTexture===!1&&g.envMapRotation.value.premultiply(dg),g.reflectivity.value=p.reflectivity,g.ior.value=p.ior,g.refractionRatio.value=p.refractionRatio),p.lightMap&&(g.lightMap.value=p.lightMap,g.lightMapIntensity.value=p.lightMapIntensity,t(p.lightMap,g.lightMapTransform)),p.aoMap&&(g.aoMap.value=p.aoMap,g.aoMapIntensity.value=p.aoMapIntensity,t(p.aoMap,g.aoMapTransform))}function a(g,p){g.diffuse.value.copy(p.color),g.opacity.value=p.opacity,p.map&&(g.map.value=p.map,t(p.map,g.mapTransform))}function o(g,p){g.dashSize.value=p.dashSize,g.totalSize.value=p.dashSize+p.gapSize,g.scale.value=p.scale}function c(g,p,b,y){g.diffuse.value.copy(p.color),g.opacity.value=p.opacity,g.size.value=p.size*b,g.scale.value=y*.5,p.map&&(g.map.value=p.map,t(p.map,g.uvTransform)),p.alphaMap&&(g.alphaMap.value=p.alphaMap,t(p.alphaMap,g.alphaMapTransform)),p.alphaTest>0&&(g.alphaTest.value=p.alphaTest)}function l(g,p){g.diffuse.value.copy(p.color),g.opacity.value=p.opacity,g.rotation.value=p.rotation,p.map&&(g.map.value=p.map,t(p.map,g.mapTransform)),p.alphaMap&&(g.alphaMap.value=p.alphaMap,t(p.alphaMap,g.alphaMapTransform)),p.alphaTest>0&&(g.alphaTest.value=p.alphaTest)}function h(g,p){g.specular.value.copy(p.specular),g.shininess.value=Math.max(p.shininess,1e-4)}function u(g,p){p.gradientMap&&(g.gradientMap.value=p.gradientMap)}function f(g,p){g.metalness.value=p.metalness,p.metalnessMap&&(g.metalnessMap.value=p.metalnessMap,t(p.metalnessMap,g.metalnessMapTransform)),g.roughness.value=p.roughness,p.roughnessMap&&(g.roughnessMap.value=p.roughnessMap,t(p.roughnessMap,g.roughnessMapTransform)),p.envMap&&(g.envMapIntensity.value=p.envMapIntensity)}function d(g,p,b){g.ior.value=p.ior,p.diffuseRoughness>0&&(g.diffuseRoughness.value=p.diffuseRoughness,p.diffuseRoughnessMap&&(g.diffuseRoughnessMap.value=p.diffuseRoughnessMap,t(p.diffuseRoughnessMap,g.diffuseRoughnessMapTransform))),p.sheen>0&&(g.sheenColor.value.copy(p.sheenColor).multiplyScalar(p.sheen),g.sheenRoughness.value=p.sheenRoughness,p.sheenColorMap&&(g.sheenColorMap.value=p.sheenColorMap,t(p.sheenColorMap,g.sheenColorMapTransform)),p.sheenRoughnessMap&&(g.sheenRoughnessMap.value=p.sheenRoughnessMap,t(p.sheenRoughnessMap,g.sheenRoughnessMapTransform))),p.clearcoat>0&&(g.clearcoat.value=p.clearcoat,g.clearcoatRoughness.value=p.clearcoatRoughness,p.clearcoatMap&&(g.clearcoatMap.value=p.clearcoatMap,t(p.clearcoatMap,g.clearcoatMapTransform)),p.clearcoatRoughnessMap&&(g.clearcoatRoughnessMap.value=p.clearcoatRoughnessMap,t(p.clearcoatRoughnessMap,g.clearcoatRoughnessMapTransform)),p.clearcoatNormalMap&&(g.clearcoatNormalMap.value=p.clearcoatNormalMap,t(p.clearcoatNormalMap,g.clearcoatNormalMapTransform),g.clearcoatNormalScale.value.copy(p.clearcoatNormalScale),p.side===ti&&g.clearcoatNormalScale.value.negate())),p.dispersion>0&&(g.dispersion.value=p.dispersion),p.retroreflectivity>0&&(g.retroreflectivity.value=p.retroreflectivity),p.iridescence>0&&(g.iridescence.value=p.iridescence,g.iridescenceIOR.value=p.iridescenceIOR,g.iridescenceThicknessMinimum.value=p.iridescenceThicknessMinimum,g.iridescenceThicknessMaximum.value=p.iridescenceThicknessMaximum,p.iridescenceMap&&(g.iridescenceMap.value=p.iridescenceMap,t(p.iridescenceMap,g.iridescenceMapTransform)),p.iridescenceThicknessMap&&(g.iridescenceThicknessMap.value=p.iridescenceThicknessMap,t(p.iridescenceThicknessMap,g.iridescenceThicknessMapTransform))),p.transmission>0&&(g.transmission.value=p.transmission,g.transmissionSamplerMap.value=b.texture,g.transmissionSamplerSize.value.set(b.width,b.height),p.transmissionMap&&(g.transmissionMap.value=p.transmissionMap,t(p.transmissionMap,g.transmissionMapTransform)),g.thickness.value=p.thickness,p.thicknessMap&&(g.thicknessMap.value=p.thicknessMap,t(p.thicknessMap,g.thicknessMapTransform)),g.attenuationDistance.value=p.attenuationDistance,g.attenuationColor.value.copy(p.attenuationColor)),p.anisotropy>0&&(g.anisotropyVector.value.set(p.anisotropy*Math.cos(p.anisotropyRotation),p.anisotropy*Math.sin(p.anisotropyRotation)),p.anisotropyMap&&(g.anisotropyMap.value=p.anisotropyMap,t(p.anisotropyMap,g.anisotropyMapTransform))),g.specularIntensity.value=p.specularIntensity,g.specularColor.value.copy(p.specularColor),p.specularColorMap&&(g.specularColorMap.value=p.specularColorMap,t(p.specularColorMap,g.specularColorMapTransform)),p.specularIntensityMap&&(g.specularIntensityMap.value=p.specularIntensityMap,t(p.specularIntensityMap,g.specularIntensityMapTransform))}function m(g,p){p.matcap&&(g.matcap.value=p.matcap)}function x(g,p){let b=e.get(p).light;g.referencePosition.value.setFromMatrixPosition(b.matrixWorld),g.nearDistance.value=b.shadow.camera.near,g.farDistance.value=b.shadow.camera.far}return{refreshFogUniforms:n,refreshMaterialUniforms:s}}function tM(i,e,t,n){let s={},r={};function a(b,y){let _=y.program;n.uniformBlockBinding(b,_,s[b.id])}function o(b,y){let _=s[b.id];_===void 0&&(m(b),_=c(b),s[b.id]=_,b.addEventListener("dispose",g));let S=y.program;n.updateUBOMapping(b,S);let T=e.render.frame;r[b.id]!==T&&(l(b),r[b.id]=T)}function c(b){let y=i.createBuffer(),_=b.__size,S=b.usage;return i.bindBuffer(i.UNIFORM_BUFFER,y),i.bufferData(i.UNIFORM_BUFFER,_,S),i.bindBuffer(i.UNIFORM_BUFFER,null),y}function l(b){let y=s[b.id],_=b.uniforms,S=b.__cache;i.bindBuffer(i.UNIFORM_BUFFER,y);for(let T=0,v=_.length;T<v;T++){let w=_[T];if(Array.isArray(w))for(let F=0,P=w.length;F<P;F++)h(w[F],T,F,S);else h(w,T,0,S)}i.bindBuffer(i.UNIFORM_BUFFER,null)}function h(b,y,_,S){if(f(b,y,_,S)===!0){let T=b.__offset,v=b.value;if(Array.isArray(v)){let w=0;for(let F=0;F<v.length;F++){let P=v[F],O=x(P,!0);u(P,b.__data,w),w+=O.storage/Float32Array.BYTES_PER_ELEMENT}}else u(v,b.__data,0);i.bufferSubData(i.UNIFORM_BUFFER,T,b.__data)}}function u(b,y,_){typeof b=="number"||typeof b=="boolean"?y[_]=b:b.isMatrix3?(y[_]=b.elements[0],y[_+1]=b.elements[1],y[_+2]=b.elements[2],y[_+3]=0,y[_+4]=b.elements[3],y[_+5]=b.elements[4],y[_+6]=b.elements[5],y[_+7]=0,y[_+8]=b.elements[6],y[_+9]=b.elements[7],y[_+10]=b.elements[8],y[_+11]=0):ArrayBuffer.isView(b)?y.set(b.subarray(0,y.length-_),_):b.toArray(y,_)}function f(b,y,_,S){let T=b.value,v=y+"_"+_;if(Array.isArray(T)){S[v]===void 0&&(S[v]=[]);let w=S[v],F=!1;for(let P=0;P<T.length;P++)d(T[P],w,P)===!0&&(F=!0);return F}return d(T,S,v)}function d(b,y,_){if(y[_]===void 0)return typeof b=="number"||typeof b=="boolean"?y[_]=b:ArrayBuffer.isView(b)?y[_]=b.slice():y[_]=b.clone(),!0;{let S=y[_];if(typeof b=="number"||typeof b=="boolean"){if(S!==b)return y[_]=b,!0}else{if(ArrayBuffer.isView(b))return!0;if(S.equals(b)===!1)return S.copy(b),!0}}return!1}function m(b){let y=b.uniforms,_=0,S=16;for(let v=0,w=y.length;v<w;v++){let F=Array.isArray(y[v])?y[v]:[y[v]];for(let P=0,O=F.length;P<O;P++){let k=F[P],Y=Array.isArray(k.value)?k.value:[k.value],L=Array.isArray(y[v])||Array.isArray(k.value),H=_;for(let Z=0,ye=Y.length;Z<ye;Z++){let q=Y[Z],ae=x(q,L),be=_%S,He=be%ae.boundary,et=be+He;_+=He,et!==0&&S-et<ae.storage&&(_+=S-et),Z===0&&(H=_),_+=ae.storage}let Q=k.type==="int"?Int32Array:k.type==="uint"?Uint32Array:Float32Array;k.__data=new Q((_-H)/Float32Array.BYTES_PER_ELEMENT),k.__offset=H}}let T=_%S;return T>0&&(_+=S-T),b.__size=_,b.__cache={},this}function x(b,y){let _={boundary:0,storage:0};return typeof b=="number"||typeof b=="boolean"?(_.boundary=4,_.storage=4):b.isVector2?(_.boundary=8,_.storage=8):b.isVector3||b.isColor?(_.boundary=16,_.storage=12):b.isVector4?(_.boundary=16,_.storage=16):b.isMatrix3?(_.boundary=16,_.storage=48):b.isMatrix4?(_.boundary=16,_.storage=64):b.isTexture?dt("WebGLRenderer: Texture samplers can not be part of an uniforms group."):ArrayBuffer.isView(b)?(_.boundary=16,_.storage=b.byteLength):dt("WebGLRenderer: Unsupported uniform value type.",b),y===!0&&(_.boundary=16,_.storage=Math.ceil(_.storage/16)*16),_}function g(b){let y=b.target;y.removeEventListener("dispose",g),i.deleteBuffer(s[y.id]),delete s[y.id],delete r[y.id]}function p(){for(let b in s)i.deleteBuffer(s[b]);s={},r={}}return{bind:a,update:o,dispose:p}}var nM=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]),Ls=null;function iM(){return Ls===null&&(Ls=new hs(nM,16,16,Gr,hi),Ls.name="DFG_LUT",Ls.minFilter=Bt,Ls.magFilter=Bt,Ls.wrapS=Wn,Ls.wrapT=Wn,Ls.generateMipmaps=!1,Ls.needsUpdate=!0),Ls}var Au=class{constructor(e={}){let{canvas:t=Am(),context:n=null,depth:s=!0,stencil:r=!1,alpha:a=!1,antialias:o=!1,premultipliedAlpha:c=!0,preserveDrawingBuffer:l=!1,powerPreference:h="default",failIfMajorPerformanceCaveat:u=!1,reversedDepthBuffer:f=!1,outputBufferType:d=li}=e;this.isWebGLRenderer=!0;let m;if(n!==null){if(typeof WebGLRenderingContext<"u"&&n instanceof WebGLRenderingContext)throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");m=n.getContextAttributes().alpha}else m=a;let x=d,g=new Set([qh,Wh,Vh]),p=new Set([li,Ei,Xo,Pa,Hh,Gh]),b=new Uint32Array(4),y=new Int32Array(4),_={textures:[],min:[],max:[],resolution:[]},S=null,T=null,v=[],w=[],F=null;this.domElement=t,this.debug={checkShaderErrors:!0,diagnostics:{keywords:!1},onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=es,this.toneMappingExposure=1,this.transmissionResolutionScale=1;let P=this,O=!1,k=null,Y=null,L=null,H=null;this._outputColorSpace=tn;let Q=0,Z=0,ye=null,q=-1,ae=null,be=new Pt,He=new Pt,et=null,te=new at(0),Ae=0,ve=t.width,Ye=t.height,N=1,K=null,ce=null,he=new Pt(0,0,ve,Ye),we=new Pt(0,0,ve,Ye),Je=!1,Ue=new ds,it=new Sh,Ze=!1,Oe=!1,lt=new $e,ot=new U,yt=new Pt,X={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},I=!1;function pe(){return ye===null?N:1}let C=n;function Fe(E,B){return t.getContext(E,B)}let Le,Me,V,Ee,fe,Ie,A,M,z,de,$,xe,De,le,ue,Ce,D,ee,ie,Te,Se,Be,ht;try{let E={alpha:!0,depth:s,stencil:r,antialias:o,premultipliedAlpha:c,preserveDrawingBuffer:l,powerPreference:h,failIfMajorPerformanceCaveat:u};if("setAttribute"in t&&t.setAttribute("data-engine",`three.js r${"187"}`),t.addEventListener("webglcontextlost",pt,!1),t.addEventListener("webglcontextrestored",Tt,!1),t.addEventListener("webglcontextcreationerror",Xe,!1),C===null){let B="webgl2";if(C=Fe(B,E),C===null)throw Fe(B)?new Error("THREE.WebGLRenderer: Error creating WebGL context with your selected attributes."):new Error("THREE.WebGLRenderer: Error creating WebGL context.")}At()}catch(E){throw t.removeEventListener("webglcontextlost",pt,!1),t.removeEventListener("webglcontextrestored",Tt,!1),t.removeEventListener("webglcontextcreationerror",Xe,!1),wt("WebGLRenderer: "+E.message),E}function At(){Le=new p_(C),Le.init(),Se=new Jy(C,Le),Me=new i_(C,Le,e,Se),V=new Ky(C,Le),Me.reversedDepthBuffer&&f&&V.buffers.depth.setReversed(!0),Y=C.createFramebuffer(),L=C.createFramebuffer(),H=C.createFramebuffer(),Ee=new b_(C),fe=new Fy,Ie=new Yy(C,Le,V,fe,Me,Se,Ee),A=new d_(P),M=new v1(C),Be=new t_(C,M),z=new m_(C,M,Ee,Be),de=new v_(C,z,M,Be,Ee),ee=new x_(C,Me,Ie),ue=new s_(fe),$=new Ly(P,A,Le,Me,Be,ue),xe=new eM(P,fe),De=new Uy,le=new Gy(Le),D=new e_(P,A,V,de,m,c),Ce=new jy(P,de,Me),ht=new tM(C,Ee,Me,V),ie=new n_(C,Le,Ee),Te=new g_(C,Le,Ee),Ee.programs=$.programs,P.capabilities=Me,P.extensions=Le,P.properties=fe,P.renderLists=De,P.shadowMap=Ce,P.state=V,P.info=Ee}x!==li&&(F=new y_(x,t.width,t.height,o,s,r));let Ne=new Fd(P,C);this.xr=Ne,this.getContext=function(){return C},this.getContextAttributes=function(){return C.getContextAttributes()},this.forceContextLoss=function(){let E=Le.get("WEBGL_lose_context");E&&E.loseContext()},this.forceContextRestore=function(){let E=Le.get("WEBGL_lose_context");E&&E.restoreContext()},this.getPixelRatio=function(){return N},this.setPixelRatio=function(E){E!==void 0&&(N=E,this.setSize(ve,Ye,!1))},this.getSize=function(E){return E.set(ve,Ye)},this.setSize=function(E,B,se=!0){if(Ne.isPresenting){dt("WebGLRenderer: Can't change size while VR device is presenting.");return}ve=E,Ye=B,t.width=Math.floor(E*N),t.height=Math.floor(B*N),se===!0&&(t.style.width=E+"px",t.style.height=B+"px"),F!==null&&F.setSize(t.width,t.height),this.setViewport(0,0,E,B)},this.getDrawingBufferSize=function(E){return E.set(ve*N,Ye*N).floor()},this.setDrawingBufferSize=function(E,B,se){ve=E,Ye=B,N=se,t.width=Math.floor(E*se),t.height=Math.floor(B*se),this.setViewport(0,0,E,B)},this.setEffects=function(E){if(x===li){wt("WebGLRenderer: setEffects() requires outputBufferType set to HalfFloatType or FloatType.");return}if(E){for(let B=0;B<E.length;B++)if(E[B].isOutputPass===!0){dt("WebGLRenderer: OutputPass is not needed in setEffects(). Tone mapping and color space conversion are applied automatically.");break}}F.setEffects(E||[])},this.getCurrentViewport=function(E){return E.copy(be)},this.getViewport=function(E){return E.copy(he)},this.setViewport=function(E,B,se,j){E.isVector4?he.set(E.x,E.y,E.z,E.w):he.set(E,B,se,j),V.viewport(be.copy(he).multiplyScalar(pe()).round())},this.getScissor=function(E){return E.copy(we)},this.setScissor=function(E,B,se,j){E.isVector4?we.set(E.x,E.y,E.z,E.w):we.set(E,B,se,j),V.scissor(He.copy(we).multiplyScalar(pe()).round())},this.getScissorTest=function(){return Je},this.setScissorTest=function(E){V.setScissorTest(Je=E)},this.setOpaqueSort=function(E){K=E},this.setTransparentSort=function(E){ce=E},this.getClearColor=function(E){return E.copy(D.getClearColor())},this.setClearColor=function(){D.setClearColor(...arguments)},this.getClearAlpha=function(){return D.getClearAlpha()},this.setClearAlpha=function(){D.setClearAlpha(...arguments)},this.clear=function(E=!0,B=!0,se=!0){let j=0;if(E){let J=!1;if(ye!==null){let Ge=ye.texture.format;J=g.has(Ge)}if(J){let Ge=ye.texture.type,Qe=p.has(Ge),ze=D.getClearColor(),je=D.getClearAlpha(),ct=ze.r,vt=ze.g,Ct=ze.b;Qe?(b[0]=ct,b[1]=vt,b[2]=Ct,b[3]=je,C.clearBufferuiv(C.COLOR,0,b)):(y[0]=ct,y[1]=vt,y[2]=Ct,y[3]=je,C.clearBufferiv(C.COLOR,0,y))}else j|=C.COLOR_BUFFER_BIT}B&&(j|=C.DEPTH_BUFFER_BIT,this.state.buffers.depth.setMask(!0)),se&&(j|=C.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),j!==0&&C.clear(j)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.setNodesHandler=function(E){E.setRenderer(this),k=E},this.dispose=function(){t.removeEventListener("webglcontextlost",pt,!1),t.removeEventListener("webglcontextrestored",Tt,!1),t.removeEventListener("webglcontextcreationerror",Xe,!1),D.dispose(),De.dispose(),le.dispose(),Ie.dispose(),fe.dispose(),A.dispose(),de.dispose(),z.dispose(),Be.dispose(),ht.dispose(),$.dispose(),Ne.dispose(),Ne.removeEventListener("sessionstart",Za),Ne.removeEventListener("sessionend",$a),as.stop()};function pt(E){E.preventDefault(),Pc("WebGLRenderer: Context Lost."),O=!0}function Tt(){Pc("WebGLRenderer: Context Restored."),O=!1;let E=Ee.autoReset,B=Ce.enabled,se=Ce.autoUpdate,j=Ce.needsUpdate,J=Ce.type;At(),Ee.autoReset=E,Ce.enabled=B,Ce.autoUpdate=se,Ce.needsUpdate=j,Ce.type=J}function Xe(E){wt("WebGLRenderer: A WebGL context could not be created. Reason: ",E.statusMessage)}function Kt(E){let B=E.target;B.removeEventListener("dispose",Kt),An(B)}function An(E){rs(E),fe.remove(E)}function rs(E){let B=fe.get(E).programs;B!==void 0&&(B.forEach(function(se){$.releaseProgram(se)}),E.isShaderMaterial&&$.releaseShaderCache(E))}this.renderBufferDirect=function(E,B,se,j,J,Ge){B===null&&(B=X);let Qe=J.isMesh&&J.matrixWorld.determinantAffine()<0,ze=pc(E,B,se,j,J);V.setMaterial(j,Qe);let je=se.index,ct=1;if(j.wireframe===!0){if(je=z.getWireframeAttribute(se),je===void 0)return;ct=2}let vt=se.drawRange,Ct=se.attributes.position,st=vt.start*ct,Ft=(vt.start+vt.count)*ct;Ge!==null&&(st=Math.max(st,Ge.start*ct),Ft=Math.min(Ft,(Ge.start+Ge.count)*ct)),je!==null?(st=Math.max(st,0),Ft=Math.min(Ft,je.count)):Ct!=null&&(st=Math.max(st,0),Ft=Math.min(Ft,Ct.count));let xn=Ft-st;if(xn<0||xn===1/0)return;Be.setup(J,j,ze,se,je);let Qt,Vt=ie;if(je!==null&&(Qt=M.get(je),Vt=Te,Vt.setIndex(Qt)),J.isMesh)j.wireframe===!0?(V.setLineWidth(j.wireframeLinewidth*pe()),Vt.setMode(C.LINES)):Vt.setMode(C.TRIANGLES);else if(J.isLine){let Rn=j.linewidth;Rn===void 0&&(Rn=1),V.setLineWidth(Rn*pe()),J.isLineSegments?Vt.setMode(C.LINES):J.isLineLoop?Vt.setMode(C.LINE_LOOP):Vt.setMode(C.LINE_STRIP)}else J.isPoints?Vt.setMode(C.POINTS):J.isSprite&&Vt.setMode(C.TRIANGLES);if(J.isBatchedMesh)if(Le.get("WEBGL_multi_draw"))Vt.renderMultiDraw(J._multiDrawStarts,J._multiDrawCounts,J._multiDrawCount);else{let Rn=J._multiDrawStarts,rt=J._multiDrawCounts,On=J._multiDrawCount,Xt=je?M.get(je).bytesPerElement:1,Ks=fe.get(j).currentProgram.getUniforms();for(let R=0;R<On;R++)Ks.setValue(C,"_gl_DrawID",R),Vt.render(Rn[R]/Xt,rt[R])}else if(J.isInstancedMesh)Vt.renderInstances(st,xn,J.count);else if(se.isInstancedBufferGeometry){let Rn=se._maxInstanceCount!==void 0?se._maxInstanceCount:1/0,rt=Math.min(se.instanceCount,Rn);Vt.renderInstances(st,xn,rt)}else Vt.render(st,xn)};function Ya(E,B,se,j){k!==null&&E.isNodeMaterial&&k.setObject(j,E),Ze===!0&&ue.setState(E,se,!1),E.transparent===!0&&E.side===Dn&&E.forceSinglePass===!1?(E.side=ti,E.needsUpdate=!0,Gn(E,B,j),E.side=Is,E.needsUpdate=!0,Gn(E,B,j),E.side=Dn):Gn(E,B,j)}this.compile=function(E,B,se=null){se===null&&(se=E),k!==null&&k.renderStart(E,B,se),T=le.get(se),T.init(B),w.push(T),se.traverseVisible(function(J){J.isLight&&J.layers.test(B.layers)&&(T.pushLight(J),J.castShadow&&T.pushShadow(J))}),E!==se&&E.traverseVisible(function(J){J.isLight&&J.layers.test(B.layers)&&(T.pushLight(J),J.castShadow&&T.pushShadow(J))}),T.setupLights(),k!==null&&k.updateLights(T.state.lightsArray),Oe=this.localClippingEnabled,Ze=ue.init(this.clippingPlanes,Oe),Ze===!0&&ue.setGlobalState(this.clippingPlanes,B),k!==null&&Ce.render(T.state.shadowsArray,se,B);let j=new Set;return E.traverse(function(J){if(!(J.isMesh||J.isPoints||J.isLine||J.isSprite))return;let Ge=J.material;if(Ge)if(Array.isArray(Ge))for(let Qe=0;Qe<Ge.length;Qe++){let ze=Ge[Qe];Ya(ze,se,B,J),j.add(ze)}else Ya(Ge,se,B,J),j.add(Ge)}),T=w.pop(),k!==null&&k.renderEnd(),j},this.compileAsync=function(E,B,se=null){let j=this.compile(E,B,se);return new Promise(J=>{function Ge(){if(j.forEach(function(Qe){let je=fe.get(Qe).currentProgram;(je===void 0||je.isReady())&&j.delete(Qe)}),j.size===0){J(E);return}setTimeout(Ge,10)}Le.get("KHR_parallel_shader_compile")!==null?Ge():setTimeout(Ge,10)})};let Ja=null;function Vs(E){Ja&&Ja(E)}function Za(){as.stop()}function $a(){as.start()}let as=new ig;as.setAnimationLoop(Vs),typeof self<"u"&&as.setContext(self),this.setAnimationLoop=function(E){Ja=E,Ne.setAnimationLoop(E),E===null?as.stop():as.start()},Ne.addEventListener("sessionstart",Za),Ne.addEventListener("sessionend",$a),this.render=function(E,B){if(B!==void 0&&B.isCamera!==!0){wt("WebGLRenderer.render: camera is not an instance of THREE.Camera.");return}if(O===!0)return;k!==null&&k.renderStart(E,B);let se=Ne.enabled===!0&&Ne.isPresenting===!0,j=F!==null&&(ye===null||se)&&F.begin(P,ye);if(E.matrixWorldAutoUpdate===!0&&E.updateMatrixWorld(),B.parent===null&&B.matrixWorldAutoUpdate===!0&&B.updateMatrixWorld(),Ne.enabled===!0&&Ne.isPresenting===!0&&(F===null||F.isCompositing()===!1)&&(Ne.cameraAutoUpdate===!0&&Ne.updateCamera(B),B=Ne.getCamera()),E.isScene===!0&&E.onBeforeRender(P,E,B,ye),T=le.get(E,w.length),T.init(B),T.state.textureUnits=Ie.getTextureUnits(),w.push(T),lt.multiplyMatrices(B.projectionMatrix,B.matrixWorldInverse),B.isArrayCamera?it.setFromArrayCamera(B):Ue.setFromProjectionMatrix(lt,Zi,B.reversedDepth),Oe=this.localClippingEnabled,Ze=ue.init(this.clippingPlanes,Oe),S=De.get(E,v.length),S.init(),v.push(S),this.info.render.frame++,Ne.enabled===!0&&Ne.isPresenting===!0){let Qe=P.xr.getDepthSensingMesh();Qe!==null&&Ws(Qe,B,-1/0,P.sortObjects)}Ws(E,B,0,P.sortObjects),S.finish(),k!==null&&k.updateLights(T.state.lightsArray),P.sortObjects===!0&&S.sort(K,ce),I=Ne.enabled===!1||Ne.isPresenting===!1||Ne.hasDepthSensing()===!1,I&&D.addToRenderList(S,E),this.info.autoReset===!0&&this.info.reset(),Ze===!0&&ue.beginShadows();let J=T.state.shadowsArray;if(Ce.render(J,E,B),Ze===!0&&ue.endShadows(),(j&&F.hasRenderPass())===!1){let Qe=S.opaque,ze=S.transmissive;if(T.setupLights(),B.isArrayCamera){let je=B.cameras;if(ze.length>0)for(let ct=0,vt=je.length;ct<vt;ct++){let Ct=je[ct];qs(Qe,ze,E,Ct)}I&&D.render(E);for(let ct=0,vt=je.length;ct<vt;ct++){let Ct=je[ct];fc(S,E,Ct,Ct.viewport)}}else ze.length>0&&qs(Qe,ze,E,B),I&&D.render(E),fc(S,E,B)}ye!==null&&Z===0&&(Ie.updateMultisampleRenderTarget(ye),Ie.updateRenderTargetMipmap(ye)),j&&F.end(P),E.isScene===!0&&E.onAfterRender(P,E,B),Be.resetDefaultState(),q=-1,ae=null,w.pop(),w.length>0?(T=w[w.length-1],Ie.setTextureUnits(T.state.textureUnits),Ze===!0&&ue.setGlobalState(P.clippingPlanes,T.state.camera)):T=null,v.pop(),v.length>0?S=v[v.length-1]:S=null,k!==null&&k.renderEnd()};function Ws(E,B,se,j){if(E.visible===!1)return;if(E.layers.test(B.layers)){if(E.isGroup)se=E.renderOrder;else if(E.isLOD)E.autoUpdate===!0&&E.update(B);else if(E.isLight)T.pushLight(E),E.castShadow&&T.pushShadow(E);else if(E.isSprite){let Qe=B.isArrayCamera?it:Ue;if(!E.frustumCulled||E.intersectsFrustum(Qe)){j&&yt.setFromMatrixPosition(E.matrixWorld).applyMatrix4(lt);let ze=de.update(E),je=E.material;je.visible&&S.push(E,ze,je,se,yt.z,null,B)}}else if(E.isMesh||E.isLine||E.isPoints){let Qe=B.isArrayCamera?it:Ue;if(!E.frustumCulled||E.intersectsFrustum(Qe)){let ze=de.update(E),je=E.material;if(j&&(E.boundingSphere!==void 0?(E.boundingSphere===null&&E.computeBoundingSphere(),yt.copy(E.boundingSphere.center)):(ze.boundingSphere===null&&ze.computeBoundingSphere(),yt.copy(ze.boundingSphere.center)),yt.applyMatrix4(E.matrixWorld).applyMatrix4(lt)),Array.isArray(je)){let ct=ze.groups;for(let vt=0,Ct=ct.length;vt<Ct;vt++){let st=ct[vt],Ft=je[st.materialIndex];Ft&&Ft.visible&&S.push(E,ze,Ft,se,yt.z,st,B)}}else je.visible&&S.push(E,ze,je,se,yt.z,null,B)}}}let Ge=E.children;for(let Qe=0,ze=Ge.length;Qe<ze;Qe++)Ws(Ge[Qe],B,se,j)}function fc(E,B,se,j){let{opaque:J,transmissive:Ge,transparent:Qe}=E;T.setupLightsView(se),Ze===!0&&ue.setGlobalState(P.clippingPlanes,se),j&&V.viewport(be.copy(j)),J.length>0&&Qa(J,B,se),Ge.length>0&&Qa(Ge,B,se),Qe.length>0&&Qa(Qe,B,se),V.buffers.depth.setTest(!0),V.buffers.depth.setMask(!0),V.buffers.color.setMask(!0),V.setPolygonOffset(!1)}function qs(E,B,se,j){if((se.isScene===!0?se.overrideMaterial:null)!==null)return;if(T.state.transmissionRenderTarget[j.id]===void 0){let st=Le.has("EXT_color_buffer_half_float")||Le.has("EXT_color_buffer_float");T.state.transmissionRenderTarget[j.id]=new rn(1,1,{generateMipmaps:!0,type:st?hi:li,minFilter:kn,samples:Math.max(4,Me.samples),stencilBuffer:r,resolveDepthBuffer:!1,resolveStencilBuffer:!1,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,colorSpace:It.workingColorSpace})}let Ge=T.state.transmissionRenderTarget[j.id],Qe=j.viewport||be;Ge.setSize(Qe.z*P.transmissionResolutionScale,Qe.w*P.transmissionResolutionScale);let ze=P.getRenderTarget(),je=P.getActiveCubeFace(),ct=P.getActiveMipmapLevel();P.setRenderTarget(Ge),P.getClearColor(te),Ae=P.getClearAlpha(),Ae<1&&P.setClearColor(16777215,.5),P.clear(),I&&D.render(se);let vt=P.toneMapping;P.toneMapping=es;let Ct=j.viewport;if(j.viewport!==void 0&&(j.viewport=void 0),T.setupLightsView(j),Ze===!0&&ue.setGlobalState(P.clippingPlanes,j),Qa(E,se,j),Ie.updateMultisampleRenderTarget(Ge),Ie.updateRenderTargetMipmap(Ge),Le.has("WEBGL_multisampled_render_to_texture")===!1){let st=!1;for(let Ft=0,xn=B.length;Ft<xn;Ft++){let Qt=B[Ft],{object:Vt,geometry:Rn,material:rt,group:On}=Qt;if(rt.side===Dn&&Vt.layers.test(j.layers)){let Xt=rt.side;rt.side=ti,rt.needsUpdate=!0,eo(Vt,se,j,Rn,rt,On),rt.side=Xt,rt.needsUpdate=!0,st=!0}}st===!0&&(Ie.updateMultisampleRenderTarget(Ge),Ie.updateRenderTargetMipmap(Ge))}P.setRenderTarget(ze,je,ct),P.setClearColor(te,Ae),Ct!==void 0&&(j.viewport=Ct),P.toneMapping=vt}function Qa(E,B,se){let j=B.isScene===!0?B.overrideMaterial:null;for(let J=0,Ge=E.length;J<Ge;J++){let Qe=E[J],{object:ze,geometry:je,group:ct}=Qe,vt=Qe.material;vt.allowOverride===!0&&j!==null&&(vt=j),ze.layers.test(se.layers)&&eo(ze,B,se,je,vt,ct)}}function eo(E,B,se,j,J,Ge){k!==null&&J.isNodeMaterial&&k.setObject(E,J),E.onBeforeRender(P,B,se,j,J,Ge),E.modelViewMatrix.multiplyMatrices(se.matrixWorldInverse,E.matrixWorld),E.normalMatrix.getNormalMatrix(E.modelViewMatrix),J.onBeforeRender(P,B,se,j,E,Ge),J.transparent===!0&&J.side===Dn&&J.forceSinglePass===!1?(J.side=ti,J.needsUpdate=!0,P.renderBufferDirect(se,B,j,J,E,Ge),J.side=Is,J.needsUpdate=!0,P.renderBufferDirect(se,B,j,J,E,Ge),J.side=Dn):P.renderBufferDirect(se,B,j,J,E,Ge),E.onAfterRender(P,B,se,j,J,Ge)}function Xs(E){let B=0;for(let se of E)se.texture!==null&&B++;return B}function Gn(E,B,se){B.isScene!==!0&&(B=X);let j=fe.get(E),J=T.state.lights,Ge=T.state.shadowsArray,Qe=J.state.version,ze=$.getParameters(E,J.state,Ge,B,se,T.state.lightProbeGridArray),je=$.getProgramCacheKey(ze),ct=j.programs;j.environment=E.isMeshStandardMaterial||E.isMeshLambertMaterial||E.isMeshPhongMaterial?B.environment:null,j.fog=B.fog;let vt=E.isMeshStandardMaterial||E.isMeshLambertMaterial&&!E.envMap||E.isMeshPhongMaterial&&!E.envMap;j.envMap=A.get(E.envMap||j.environment,vt),j.envMapRotation=j.environment!==null&&E.envMap===null?B.environmentRotation:E.envMapRotation,ct===void 0&&(E.addEventListener("dispose",Kt),ct=new Map,j.programs=ct,j.programVariants=new Map);let Ct=ct.get(je);if(Ct!==void 0){if(j.currentProgram===Ct&&j.lightsStateVersion===Qe)return _s(E,ze),Ct}else ze.uniforms=$.getUniforms(E),k!==null&&E.isNodeMaterial&&k.build(E,se,ze),E.onBeforeCompile(ze,P),Ct=$.acquireProgram(ze,je),ct.set(je,Ct),j.uniforms=ze.uniforms;let st=j.uniforms;return(!E.isShaderMaterial&&!E.isRawShaderMaterial||E.clipping===!0)&&(st.clippingPlanes=ue.uniform),_s(E,ze),j.needsLights=js(E),j.lightsStateVersion=Qe,j.needsLights&&(st.ambientLightColor.value=J.state.ambient,st.lightProbe.value=J.state.probe,st.sunLights.value=J.state.sun,st.sunLightShadows.value=J.state.sunShadow,st.directionalLights.value=J.state.directional,st.directionalLightShadows.value=J.state.directionalShadow,st.spotLights.value=J.state.spot,st.spotLightShadows.value=J.state.spotShadow,st.rectAreaLights.value=J.state.rectArea,st.ltc_1.value=J.state.rectAreaLTC1,st.ltc_2.value=J.state.rectAreaLTC2,st.pointLights.value=J.state.point,st.pointLightShadows.value=J.state.pointShadow,st.hemisphereLights.value=J.state.hemi,st.sunShadowMatrix.value=J.state.sunShadowMatrix,st.sunShadowCascade.value=J.state.sunShadowCascade,st.directionalShadowMatrix.value=J.state.directionalShadowMatrix,st.spotLightMatrix.value=J.state.spotLightMatrix,st.spotLightMap.value=J.state.spotLightMap,st.pointShadowMatrix.value=J.state.pointShadowMatrix),j.numLightProbeGrids=Xs(T.state.lightProbeGridArray),j.currentProgram=Ct,j.uniformsList=null,Ct}function dc(E,B,se,j,J){let Ge=fe.get(E),Qe=Ge.currentProgram.id+","+j+","+J,ze=Ge.programVariants.get(Qe);return ze===void 0?(ze=Gn(E,B,se),Ge.programVariants.set(Qe,ze)):(Ge.currentProgram=ze,Ge.uniformsList=null,Ge.outputColorSpace=j,Ge.toneMapping=J),ze}function Vn(E){if(E.uniformsList===null){let B=E.currentProgram.getUniforms();E.uniformsList=Jo.seqWithValue(B.seq,E.uniforms)}return E.uniformsList}function _s(E,B){let se=fe.get(E);se.outputColorSpace=B.outputColorSpace,se.batching=B.batching,se.batchingColor=B.batchingColor,se.instancing=B.instancing,se.instancingColor=B.instancingColor,se.instancingMorph=B.instancingMorph,se.skinning=B.skinning,se.morphTargets=B.morphTargets,se.morphNormals=B.morphNormals,se.morphColors=B.morphColors,se.morphTargetsCount=B.morphTargetsCount,se.numClippingPlanes=B.numClippingPlanes,se.numIntersection=B.numClipIntersection,se.vertexAlphas=B.vertexAlphas,se.vertexTangents=B.vertexTangents,se.toneMapping=B.toneMapping}function pc(E,B,se,j,J){B.isScene!==!0&&(B=X),Ie.resetTextureUnits();let Ge=B.fog,Qe=j.isMeshStandardMaterial||j.isMeshLambertMaterial||j.isMeshPhongMaterial?B.environment:null,ze=ye===null?P.outputColorSpace:ye.isXRRenderTarget===!0?ye.texture.colorSpace:It.workingColorSpace,je=j.isMeshStandardMaterial||j.isMeshLambertMaterial&&!j.envMap||j.isMeshPhongMaterial&&!j.envMap,ct=A.get(j.envMap||Qe,je),vt=j.vertexColors===!0&&!!se.attributes.color&&se.attributes.color.itemSize===4,Ct=!!se.attributes.tangent&&(!!j.normalMap||j.anisotropy>0),st=!!se.morphAttributes.position,Ft=!!se.morphAttributes.normal,xn=!!se.morphAttributes.color,Qt=es;j.toneMapped&&(ye===null||ye.isXRRenderTarget===!0)&&(Qt=P.toneMapping);let Vt=se.morphAttributes.position||se.morphAttributes.normal||se.morphAttributes.color,Rn=Vt!==void 0?Vt.length:0,rt=fe.get(j),On=T.state.lights;if(Ze===!0&&(Oe===!0||E!==ae)){let ge=E===ae&&j.id===q;ue.setState(j,E,ge)}let Xt=!1,Ks=!1;j.version===rt.__version?rt.needsLights&&rt.lightsStateVersion!==On.state.version||J.isBatchedMesh&&rt.batching===!1||!J.isBatchedMesh&&rt.batching===!0||J.isBatchedMesh&&rt.batchingColor===!0&&J._colorsTexture===null||J.isBatchedMesh&&rt.batchingColor===!1&&J._colorsTexture!==null||J.isInstancedMesh&&rt.instancing===!1||!J.isInstancedMesh&&rt.instancing===!0||J.isSkinnedMesh&&rt.skinning===!1||!J.isSkinnedMesh&&rt.skinning===!0||J.isInstancedMesh&&rt.instancingColor===!0&&J.instanceColor===null||J.isInstancedMesh&&rt.instancingColor===!1&&J.instanceColor!==null||J.isInstancedMesh&&rt.instancingMorph===!0&&J.morphTexture===null||J.isInstancedMesh&&rt.instancingMorph===!1&&J.morphTexture!==null||rt.envMap!==ct||j.fog===!0&&rt.fog!==Ge||rt.numClippingPlanes!==void 0&&(rt.numClippingPlanes!==ue.numPlanes||rt.numIntersection!==ue.numIntersection)||rt.vertexAlphas!==vt||rt.vertexTangents!==Ct||rt.morphTargets!==st||rt.morphNormals!==Ft||rt.morphColors!==xn||rt.morphTargetsCount!==Rn||rt.numLightProbeGrids!==Xs(T.state.lightProbeGridArray)?Xt=!0:(rt.outputColorSpace!==ze||rt.toneMapping!==Qt)&&(Ks=!0):(Xt=!0,rt.__version=j.version);let R=rt.currentProgram;(Xt===!0||Ks===!0)&&(R=Ks===!0?dc(j,B,J,ze,Qt):Gn(j,B,J),k&&j.isNodeMaterial&&k.onUpdateProgram(j,R,rt));let G=!1,W=!1,re=!1,oe=R.getUniforms(),me=rt.uniforms;if(V.useProgram(R.program)&&(G=!0,W=!0,re=!0),j.id!==q&&(q=j.id,W=!0),G||ae!==E){V.buffers.depth.getReversed()&&E.reversedDepth!==!0&&(E._reversedDepth=!0,E.updateProjectionMatrix()),oe.setValue(C,"projectionMatrix",E.projectionMatrix),oe.setValue(C,"viewMatrix",E.matrixWorldInverse);let We=oe.map.cameraPosition;We!==void 0&&We.setValue(C,ot.setFromMatrixPosition(E.matrixWorld)),Me.logarithmicDepthBuffer&&oe.setValue(C,"logDepthBufFC",2/(Math.log(E.far+1)/Math.LN2)),(j.isMeshPhongMaterial||j.isMeshToonMaterial||j.isMeshLambertMaterial||j.isMeshBasicMaterial||j.isMeshStandardMaterial||j.isShaderMaterial)&&oe.setValue(C,"isOrthographic",E.isOrthographicCamera===!0),ae!==E&&(ae=E,W=!0,re=!0)}if(rt.needsLights&&(On.state.sunShadowMap.length>0&&oe.setValue(C,"sunShadowMap",On.state.sunShadowMap,Ie),On.state.directionalShadowMap.length>0&&oe.setValue(C,"directionalShadowMap",On.state.directionalShadowMap,Ie),On.state.spotShadowMap.length>0&&oe.setValue(C,"spotShadowMap",On.state.spotShadowMap,Ie),On.state.pointShadowMap.length>0&&oe.setValue(C,"pointShadowMap",On.state.pointShadowMap,Ie)),J.isSkinnedMesh){oe.setOptional(C,J,"bindMatrix"),oe.setOptional(C,J,"bindMatrixInverse");let ge=J.skeleton;ge&&(ge.boneTexture===null&&ge.computeBoneTexture(),oe.setValue(C,"boneTexture",ge.boneTexture,Ie))}J.isBatchedMesh&&(oe.setOptional(C,J,"batchingTexture"),oe.setValue(C,"batchingTexture",J._matricesTexture,Ie),oe.setOptional(C,J,"batchingIdTexture"),oe.setValue(C,"batchingIdTexture",J._indirectTexture,Ie),oe.setOptional(C,J,"batchingColorTexture"),J._colorsTexture!==null&&oe.setValue(C,"batchingColorTexture",J._colorsTexture,Ie));let ke=se.morphAttributes;if((ke.position!==void 0||ke.normal!==void 0||ke.color!==void 0)&&ee.update(J,se,R),(W||rt.receiveShadow!==J.receiveShadow)&&(rt.receiveShadow=J.receiveShadow,oe.setValue(C,"receiveShadow",J.receiveShadow)),(j.isMeshStandardMaterial||j.isMeshLambertMaterial||j.isMeshPhongMaterial)&&j.envMap===null&&B.environment!==null&&(me.envMapIntensity.value=B.environmentIntensity),me.dfgLUT!==void 0&&(me.dfgLUT.value=iM()),W){if(oe.setValue(C,"toneMappingExposure",P.toneMappingExposure),rt.needsLights&&ki(me,re),Ge&&j.fog===!0&&xe.refreshFogUniforms(me,Ge),xe.refreshMaterialUniforms(me,j,N,Ye,T.state.transmissionRenderTarget[E.id]),rt.needsLights&&rt.numLightProbeGrids>0){let ge=_,We=0;for(let ft of T.state.lightProbeGridArray)ft.texture!==null&&(ge.textures[We]=ft.texture,ge.min[We]=ft.boundingBox.min,ge.max[We]=ft.boundingBox.max,ge.resolution[We]=ft.resolution,We++);for(let ft in ge)ge[ft].length=We;me.probesSH.value=ge.textures,me.probesMin.value=ge.min,me.probesMax.value=ge.max,me.probesResolution.value=ge.resolution}Jo.upload(C,Vn(rt),me,Ie)}if(j.isShaderMaterial&&j.uniformsNeedUpdate===!0&&(Jo.upload(C,Vn(rt),me,Ie),j.uniformsNeedUpdate=!1),j.isSpriteMaterial&&oe.setValue(C,"center",J.center),oe.setValue(C,"modelViewMatrix",J.modelViewMatrix),oe.setValue(C,"normalMatrix",J.normalMatrix),oe.setValue(C,"modelMatrix",J.matrixWorld),j.uniformsGroups!==void 0){let ge=j.uniformsGroups;for(let We=0,ft=ge.length;We<ft;We++){let xt=ge[We];ht.update(xt,R),ht.bind(xt,R)}}return R}function ki(E,B){E.ambientLightColor.needsUpdate=B,E.lightProbe.needsUpdate=B,E.sunLights.needsUpdate=B,E.sunLightShadows.needsUpdate=B,E.directionalLights.needsUpdate=B,E.directionalLightShadows.needsUpdate=B,E.pointLights.needsUpdate=B,E.pointLightShadows.needsUpdate=B,E.spotLights.needsUpdate=B,E.spotLightShadows.needsUpdate=B,E.rectAreaLights.needsUpdate=B,E.hemisphereLights.needsUpdate=B}function js(E){return E.isMeshLambertMaterial||E.isMeshToonMaterial||E.isMeshPhongMaterial||E.isMeshStandardMaterial||E.isShadowMaterial||E.isShaderMaterial&&E.lights===!0}this.getActiveCubeFace=function(){return Q},this.getActiveMipmapLevel=function(){return Z},this.getRenderTarget=function(){return ye},this.setRenderTargetTextures=function(E,B,se){let j=fe.get(E);j.__autoAllocateDepthBuffer=E.resolveDepthBuffer===!1,j.__autoAllocateDepthBuffer===!1&&(j.__useRenderToTexture=!1),fe.get(E.texture).__webglTexture=B,fe.get(E.depthTexture).__webglTexture=j.__autoAllocateDepthBuffer?void 0:se,j.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(E,B){let se=fe.get(E);se.__webglFramebuffer=B,se.__useDefaultFramebuffer=B===void 0},this.setRenderTarget=function(E,B=0,se=0){ye=E,Q=B,Z=se;let j=null,J=!1,Ge=!1;if(E){let ze=fe.get(E);if(ze.__useDefaultFramebuffer!==void 0){V.bindFramebuffer(C.FRAMEBUFFER,ze.__webglFramebuffer),be.copy(E.viewport),He.copy(E.scissor),et=E.scissorTest,V.viewport(be),V.scissor(He),V.setScissorTest(et),q=-1;return}else if(ze.__webglFramebuffer===void 0)Ie.setupRenderTarget(E);else if(ze.__hasExternalTextures)Ie.rebindTextures(E,fe.get(E.texture).__webglTexture,fe.get(E.depthTexture).__webglTexture);else if(E.depthBuffer){let vt=E.depthTexture;if(ze.__boundDepthTexture!==vt){if(vt!==null&&fe.has(vt)&&(E.width!==vt.image.width||E.height!==vt.image.height))throw new Error("THREE.WebGLRenderer: Attached DepthTexture is initialized to the incorrect size.");Ie.setupDepthRenderbuffer(E)}}let je=E.texture;(je.isData3DTexture||je.isDataArrayTexture||je.isCompressedArrayTexture)&&(Ge=!0);let ct=fe.get(E).__webglFramebuffer;E.isWebGLCubeRenderTarget?(Array.isArray(ct[B])?j=ct[B][se]:j=ct[B],J=!0):E.samples>0&&Ie.useMultisampledRTT(E)===!1?j=fe.get(E).__webglMultisampledFramebuffer:Array.isArray(ct)?j=ct[se]:j=ct,be.copy(E.viewport),He.copy(E.scissor),et=E.scissorTest}else be.copy(he).multiplyScalar(N).floor(),He.copy(we).multiplyScalar(N).floor(),et=Je;if(se!==0&&(j=Y),V.bindFramebuffer(C.FRAMEBUFFER,j)&&V.drawBuffers(E,j),V.viewport(be),V.scissor(He),V.setScissorTest(et),J){let ze=fe.get(E.texture);C.framebufferTexture2D(C.FRAMEBUFFER,C.COLOR_ATTACHMENT0,C.TEXTURE_CUBE_MAP_POSITIVE_X+B,ze.__webglTexture,se)}else if(Ge){let ze=B;for(let je=0;je<E.textures.length;je++){let ct=fe.get(E.textures[je]);C.framebufferTextureLayer(C.FRAMEBUFFER,C.COLOR_ATTACHMENT0+je,ct.__webglTexture,se,ze)}}else if(E!==null&&se!==0){let ze=fe.get(E.texture);C.framebufferTexture2D(C.FRAMEBUFFER,C.COLOR_ATTACHMENT0,C.TEXTURE_2D,ze.__webglTexture,se)}q=-1};function to(E){let B=fe.get(E);return(B.__readFormat!==E.format||B.__readType!==E.type)&&(B.__readFormat=E.format,B.__readType=E.type,B.__formatReadable=Me.textureFormatReadable(E.format),B.__typeReadable=Me.textureTypeReadable(E.type)),B}this.readRenderTargetPixels=function(E,B,se,j,J,Ge,Qe,ze=0){if(!(E&&E.isWebGLRenderTarget)){wt("WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");return}let je=fe.get(E).__webglFramebuffer;if(E.isWebGLCubeRenderTarget&&Qe!==void 0&&(je=je[Qe],Array.isArray(je)&&(je=je[0])),je){V.bindFramebuffer(C.FRAMEBUFFER,je);try{let ct=E.textures[ze],vt=ct.format,Ct=ct.type;E.textures.length>1&&C.readBuffer(C.COLOR_ATTACHMENT0+ze);let st=to(ct);if(st.__formatReadable===!1){wt("WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");return}if(st.__typeReadable===!1){wt("WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");return}B>=0&&B<=E.width-j&&se>=0&&se<=E.height-J&&C.readPixels(B,se,j,J,Se.convert(vt),Se.convert(Ct),Ge)}finally{let ct=ye!==null?fe.get(ye).__webglFramebuffer:null;V.bindFramebuffer(C.FRAMEBUFFER,ct)}}},this.readRenderTargetPixelsAsync=async function(E,B,se,j,J,Ge,Qe,ze=0){if(!(E&&E.isWebGLRenderTarget))throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let je=fe.get(E).__webglFramebuffer;if(E.isWebGLCubeRenderTarget&&Qe!==void 0&&(je=je[Qe],Array.isArray(je)&&(je=je[0])),je)if(B>=0&&B<=E.width-j&&se>=0&&se<=E.height-J){V.bindFramebuffer(C.FRAMEBUFFER,je);let ct=E.textures[ze],vt=ct.format,Ct=ct.type;E.textures.length>1&&C.readBuffer(C.COLOR_ATTACHMENT0+ze);let st=to(ct);if(st.__formatReadable===!1)throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if(st.__typeReadable===!1)throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");let Ft=C.createBuffer();C.bindBuffer(C.PIXEL_PACK_BUFFER,Ft),C.bufferData(C.PIXEL_PACK_BUFFER,Ge.byteLength,C.STREAM_READ),C.readPixels(B,se,j,J,Se.convert(vt),Se.convert(Ct),0),C.bindBuffer(C.PIXEL_PACK_BUFFER,null);let xn=ye!==null?fe.get(ye).__webglFramebuffer:null;V.bindFramebuffer(C.FRAMEBUFFER,xn);let Qt=C.fenceSync(C.SYNC_GPU_COMMANDS_COMPLETE,0);return C.flush(),await Cm(C,Qt,4),C.bindBuffer(C.PIXEL_PACK_BUFFER,Ft),C.getBufferSubData(C.PIXEL_PACK_BUFFER,0,Ge),C.bindBuffer(C.PIXEL_PACK_BUFFER,null),C.deleteBuffer(Ft),C.deleteSync(Qt),Ge}else throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")},this.copyFramebufferToTexture=function(E,B=null,se=0){let j=Math.pow(2,-se),J=Math.floor(E.image.width*j),Ge=Math.floor(E.image.height*j),Qe=B!==null?B.x:0,ze=B!==null?B.y:0;Ie.setTexture2D(E,0),C.copyTexSubImage2D(C.TEXTURE_2D,se,0,0,Qe,ze,J,Ge),V.unbindTexture()},this.copyTextureToTexture=function(E,B,se=null,j=null,J=0,Ge=0){let Qe,ze,je,ct,vt,Ct,st,Ft,xn,Qt=E.isCompressedTexture?E.mipmaps[Ge]:E.image;if(se!==null)Qe=se.max.x-se.min.x,ze=se.max.y-se.min.y,je=se.isBox3?se.max.z-se.min.z:1,ct=se.min.x,vt=se.min.y,Ct=se.isBox3?se.min.z:0;else{let oe=Math.pow(2,-J);Qe=Math.floor(Qt.width*oe),ze=Math.floor(Qt.height*oe),E.isDataArrayTexture?je=Qt.depth:E.isData3DTexture?je=Math.floor(Qt.depth*oe):je=1,ct=0,vt=0,Ct=0}j!==null?(st=j.x,Ft=j.y,xn=j.z):(st=0,Ft=0,xn=0);let Vt=Se.convert(B.format),Rn=Se.convert(B.type),rt;B.isData3DTexture?(Ie.setTexture3D(B,0),rt=C.TEXTURE_3D):B.isDataArrayTexture||B.isCompressedArrayTexture?(Ie.setTexture2DArray(B,0),rt=C.TEXTURE_2D_ARRAY):(Ie.setTexture2D(B,0),rt=C.TEXTURE_2D),V.activeTexture(C.TEXTURE0),V.pixelStorei(C.UNPACK_FLIP_Y_WEBGL,B.flipY),V.pixelStorei(C.UNPACK_PREMULTIPLY_ALPHA_WEBGL,B.premultiplyAlpha),V.pixelStorei(C.UNPACK_ALIGNMENT,B.unpackAlignment);let On=V.getParameter(C.UNPACK_ROW_LENGTH),Xt=V.getParameter(C.UNPACK_IMAGE_HEIGHT),Ks=V.getParameter(C.UNPACK_SKIP_PIXELS),R=V.getParameter(C.UNPACK_SKIP_ROWS),G=V.getParameter(C.UNPACK_SKIP_IMAGES);V.pixelStorei(C.UNPACK_ROW_LENGTH,Qt.width),V.pixelStorei(C.UNPACK_IMAGE_HEIGHT,Qt.height),V.pixelStorei(C.UNPACK_SKIP_PIXELS,ct),V.pixelStorei(C.UNPACK_SKIP_ROWS,vt),V.pixelStorei(C.UNPACK_SKIP_IMAGES,Ct);let W=E.isDataArrayTexture||E.isData3DTexture,re=B.isDataArrayTexture||B.isData3DTexture;if(E.isDepthTexture){let oe=fe.get(E),me=fe.get(B),ke=fe.get(oe.__renderTarget),ge=fe.get(me.__renderTarget);V.bindFramebuffer(C.READ_FRAMEBUFFER,ke.__webglFramebuffer),V.bindFramebuffer(C.DRAW_FRAMEBUFFER,ge.__webglFramebuffer);for(let We=0;We<je;We++)W&&(C.framebufferTextureLayer(C.READ_FRAMEBUFFER,C.COLOR_ATTACHMENT0,fe.get(E).__webglTexture,J,Ct+We),C.framebufferTextureLayer(C.DRAW_FRAMEBUFFER,C.COLOR_ATTACHMENT0,fe.get(B).__webglTexture,Ge,xn+We)),C.blitFramebuffer(ct,vt,ct+Qe,vt+ze,st,Ft,st+Qe,Ft+ze,C.DEPTH_BUFFER_BIT,C.NEAREST);V.bindFramebuffer(C.READ_FRAMEBUFFER,null),V.bindFramebuffer(C.DRAW_FRAMEBUFFER,null)}else if(J!==0||E.isRenderTargetTexture||fe.has(E)){let oe=fe.get(E),me=fe.get(B);V.bindFramebuffer(C.READ_FRAMEBUFFER,L),V.bindFramebuffer(C.DRAW_FRAMEBUFFER,H);for(let ke=0;ke<je;ke++)W?C.framebufferTextureLayer(C.READ_FRAMEBUFFER,C.COLOR_ATTACHMENT0,oe.__webglTexture,J,Ct+ke):C.framebufferTexture2D(C.READ_FRAMEBUFFER,C.COLOR_ATTACHMENT0,C.TEXTURE_2D,oe.__webglTexture,J),re?C.framebufferTextureLayer(C.DRAW_FRAMEBUFFER,C.COLOR_ATTACHMENT0,me.__webglTexture,Ge,xn+ke):C.framebufferTexture2D(C.DRAW_FRAMEBUFFER,C.COLOR_ATTACHMENT0,C.TEXTURE_2D,me.__webglTexture,Ge),J!==0?C.blitFramebuffer(ct,vt,ct+Qe,vt+ze,st,Ft,st+Qe,Ft+ze,C.COLOR_BUFFER_BIT,C.NEAREST):re?C.copyTexSubImage3D(rt,Ge,st,Ft,xn+ke,ct,vt,Qe,ze):C.copyTexSubImage2D(rt,Ge,st,Ft,ct,vt,Qe,ze);V.bindFramebuffer(C.READ_FRAMEBUFFER,null),V.bindFramebuffer(C.DRAW_FRAMEBUFFER,null)}else re?E.isDataTexture||E.isData3DTexture?C.texSubImage3D(rt,Ge,st,Ft,xn,Qe,ze,je,Vt,Rn,Qt.data):B.isCompressedArrayTexture?C.compressedTexSubImage3D(rt,Ge,st,Ft,xn,Qe,ze,je,Vt,Qt.data):C.texSubImage3D(rt,Ge,st,Ft,xn,Qe,ze,je,Vt,Rn,Qt):E.isDataTexture?C.texSubImage2D(C.TEXTURE_2D,Ge,st,Ft,Qe,ze,Vt,Rn,Qt.data):E.isCompressedTexture?C.compressedTexSubImage2D(C.TEXTURE_2D,Ge,st,Ft,Qt.width,Qt.height,Vt,Qt.data):C.texSubImage2D(C.TEXTURE_2D,Ge,st,Ft,Qe,ze,Vt,Rn,Qt);V.pixelStorei(C.UNPACK_ROW_LENGTH,On),V.pixelStorei(C.UNPACK_IMAGE_HEIGHT,Xt),V.pixelStorei(C.UNPACK_SKIP_PIXELS,Ks),V.pixelStorei(C.UNPACK_SKIP_ROWS,R),V.pixelStorei(C.UNPACK_SKIP_IMAGES,G),Ge===0&&B.generateMipmaps===!0&&B.mipmapsAutoUpdate===!0&&C.generateMipmap(rt),V.unbindTexture()},this.initRenderTarget=function(E){fe.get(E).__webglFramebuffer===void 0&&Ie.setupRenderTarget(E)},this.initTexture=function(E){E.isCubeTexture?Ie.setTextureCube(E,0):E.isData3DTexture?Ie.setTexture3D(E,0):E.isDataArrayTexture||E.isCompressedArrayTexture?Ie.setTexture2DArray(E,0):Ie.setTexture2D(E,0),V.unbindTexture()},this.resetState=function(){Q=0,Z=0,ye=null,V.reset(),Be.reset()},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return Zi}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(e){this._outputColorSpace=e;let t=this.getContext();t.drawingBufferColorSpace=It._getDrawingBufferColorSpace(e),t.unpackColorSpace=It._getUnpackColorSpace()}};function Nd(i,e){if(e===ud)return console.warn("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Geometry already defined as triangles."),i;if(e===Ko||e===el){let t=i.getIndex();if(t===null){let r=[],a=i.getAttribute("position");if(a!==void 0){for(let o=0;o<a.count;o++)r.push(o);i.setIndex(r),t=i.getIndex()}else return console.error("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Undefined position attribute. Processing not possible."),i}let n=t.count-2,s=[];if(e===Ko)for(let r=1;r<=n;r++)s.push(t.getX(0)),s.push(t.getX(r)),s.push(t.getX(r+1));else for(let r=0;r<n;r++)r%2===0?(s.push(t.getX(r)),s.push(t.getX(r+1)),s.push(t.getX(r+2))):(s.push(t.getX(r+2)),s.push(t.getX(r+1)),s.push(t.getX(r)));return s.length/3!==n&&console.error("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Unable to generate correct amount of triangles."),i.setIndex(s),i.clearGroups(),i}else return console.error("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Unknown draw mode:",e),i}function pg(i){let e=new Map,t=new Map,n=i.clone();return mg(i,n,function(s,r){e.set(r,s),t.set(s,r)}),n.traverse(function(s){if(!s.isSkinnedMesh)return;let r=s,a=e.get(s),o=a.skeleton.bones;r.skeleton=a.skeleton.clone(),r.bindMatrix.copy(a.bindMatrix),r.skeleton.bones=o.map(function(c){return t.get(c)}),r.bind(r.skeleton,r.bindMatrix)}),n}function mg(i,e,t){t(i,e);for(let n=0;n<i.children.length;n++)mg(i.children[n],e.children[n],t)}var Pu=class extends Ps{constructor(e){super(e),this.dracoLoader=null,this.ktx2Loader=null,this.meshoptDecoder=null,this.pluginCallbacks=[],this.register(function(t){return new Gd(t)}),this.register(function(t){return new Vd(t)}),this.register(function(t){return new Wd(t)}),this.register(function(t){return new Qd(t)}),this.register(function(t){return new e0(t)}),this.register(function(t){return new t0(t)}),this.register(function(t){return new Xd(t)}),this.register(function(t){return new jd(t)}),this.register(function(t){return new Kd(t)}),this.register(function(t){return new Yd(t)}),this.register(function(t){return new Hd(t)}),this.register(function(t){return new Jd(t)}),this.register(function(t){return new qd(t)}),this.register(function(t){return new $d(t)}),this.register(function(t){return new Zd(t)}),this.register(function(t){return new kd(t)}),this.register(function(t){return new Iu(t,Lt.EXT_MESHOPT_COMPRESSION)}),this.register(function(t){return new Iu(t,Lt.KHR_MESHOPT_COMPRESSION)}),this.register(function(t){return new n0(t)})}load(e,t,n,s){let r=this,a;if(this.resourcePath!=="")a=this.resourcePath;else if(this.path!==""){let l=fr.extractUrlBase(e);a=fr.resolveURL(l,this.path)}else a=fr.extractUrlBase(e);this.manager.itemStart(e);let o=function(l){s?s(l):console.error(l),r.manager.itemError(e),r.manager.itemEnd(e)},c=new Bo(this.manager);c.setPriority(this.priority),c.setCache(this.cache),c.setPath(this.path),c.setResponseType("arraybuffer"),c.setRequestHeader(this.requestHeader),c.setWithCredentials(this.withCredentials),c.load(e,function(l){try{r.parse(l,a,function(h){t(h),r.manager.itemEnd(e)},o)}catch(h){o(h)}},n,o)}setDRACOLoader(e){return this.dracoLoader=e,this}setKTX2Loader(e){return this.ktx2Loader=e,this}setMeshoptDecoder(e){return this.meshoptDecoder=e,this}register(e){return this.pluginCallbacks.indexOf(e)===-1&&this.pluginCallbacks.push(e),this}unregister(e){return this.pluginCallbacks.indexOf(e)!==-1&&this.pluginCallbacks.splice(this.pluginCallbacks.indexOf(e),1),this}parse(e,t,n,s){let r,a={},o={},c=new TextDecoder;if(typeof e=="string")r=JSON.parse(e);else if(e instanceof ArrayBuffer)if(c.decode(new Uint8Array(e,0,4))===_g){try{a[Lt.KHR_BINARY_GLTF]=new i0(e)}catch(u){s&&s(u);return}r=JSON.parse(a[Lt.KHR_BINARY_GLTF].content)}else r=JSON.parse(c.decode(e));else r=e;if(r.asset===void 0||r.asset.version[0]<2){s&&s(new Error("THREE.GLTFLoader: Unsupported asset. glTF versions >=2.0 are supported."));return}let l=new h0(r,{path:t||this.resourcePath||"",crossOrigin:this.crossOrigin,priority:this.priority,cache:this.cache,withCredentials:this.withCredentials,requestHeader:this.requestHeader,manager:this.manager,ktx2Loader:this.ktx2Loader,meshoptDecoder:this.meshoptDecoder});l.fileLoader.setRequestHeader(this.requestHeader);for(let h=0;h<this.pluginCallbacks.length;h++){let u=this.pluginCallbacks[h](l);u.name||console.error("THREE.GLTFLoader: Invalid plugin found: missing name"),o[u.name]=u,a[u.name]=!0}if(r.extensionsUsed)for(let h=0;h<r.extensionsUsed.length;++h){let u=r.extensionsUsed[h],f=r.extensionsRequired||[];switch(u){case Lt.KHR_MATERIALS_UNLIT:a[u]=new zd;break;case Lt.KHR_DRACO_MESH_COMPRESSION:a[u]=new s0(r,this.dracoLoader);break;case Lt.KHR_TEXTURE_TRANSFORM:a[u]=new r0;break;case Lt.KHR_MESH_QUANTIZATION:a[u]=new a0;break;default:f.indexOf(u)>=0&&o[u]===void 0&&console.warn('THREE.GLTFLoader: Unknown extension "'+u+'".')}}l.setExtensions(a),l.setPlugins(o),l.parse(n,s)}parseAsync(e,t){let n=this;return new Promise(function(s,r){n.parse(e,t,s,r)})}};function sM(){let i={};return{get:function(e){return i[e]},add:function(e,t){i[e]=t},remove:function(e){delete i[e]},removeAll:function(){i={}}}}function vn(i,e,t){let n=i.json.materials[e];return n.extensions&&n.extensions[t]?n.extensions[t]:null}var Lt={KHR_BINARY_GLTF:"KHR_binary_glTF",KHR_DRACO_MESH_COMPRESSION:"KHR_draco_mesh_compression",KHR_LIGHTS_PUNCTUAL:"KHR_lights_punctual",KHR_MATERIALS_CLEARCOAT:"KHR_materials_clearcoat",KHR_MATERIALS_DIFFUSE_ROUGHNESS:"KHR_materials_diffuse_roughness",KHR_MATERIALS_DISPERSION:"KHR_materials_dispersion",KHR_MATERIALS_IOR:"KHR_materials_ior",KHR_MATERIALS_SHEEN:"KHR_materials_sheen",KHR_MATERIALS_SPECULAR:"KHR_materials_specular",KHR_MATERIALS_TRANSMISSION:"KHR_materials_transmission",KHR_MATERIALS_IRIDESCENCE:"KHR_materials_iridescence",KHR_MATERIALS_ANISOTROPY:"KHR_materials_anisotropy",KHR_MATERIALS_UNLIT:"KHR_materials_unlit",KHR_MATERIALS_VOLUME:"KHR_materials_volume",KHR_TEXTURE_BASISU:"KHR_texture_basisu",KHR_TEXTURE_TRANSFORM:"KHR_texture_transform",KHR_MESH_QUANTIZATION:"KHR_mesh_quantization",KHR_MATERIALS_EMISSIVE_STRENGTH:"KHR_materials_emissive_strength",EXT_MATERIALS_BUMP:"EXT_materials_bump",EXT_TEXTURE_WEBP:"EXT_texture_webp",EXT_TEXTURE_AVIF:"EXT_texture_avif",EXT_MESHOPT_COMPRESSION:"EXT_meshopt_compression",KHR_MESHOPT_COMPRESSION:"KHR_meshopt_compression",EXT_MESH_GPU_INSTANCING:"EXT_mesh_gpu_instancing"},kd=class{constructor(e){this.parser=e,this.name=Lt.KHR_LIGHTS_PUNCTUAL,this.cache={refs:{},uses:{}}}_markDefs(){let e=this.parser,t=this.parser.json.nodes||[];for(let n=0,s=t.length;n<s;n++){let r=t[n];r.extensions&&r.extensions[this.name]&&r.extensions[this.name].light!==void 0&&e._addNodeRef(this.cache,r.extensions[this.name].light)}}_loadLight(e){let t=this.parser,n="light:"+e,s=t.cache.get(n);if(s)return s;let r=t.json,c=((r.extensions&&r.extensions[this.name]||{}).lights||[])[e],l,h=new at(16777215);c.color!==void 0&&h.setRGB(c.color[0],c.color[1],c.color[2],Qn);let u=c.range!==void 0?c.range:0;switch(c.type){case"directional":l=new Ea(h),l.target.position.set(0,0,-1),l.add(l.target);break;case"point":l=new qc(h),l.distance=u;break;case"spot":l=new Wc(h),l.distance=u,c.spot=c.spot||{},c.spot.innerConeAngle=c.spot.innerConeAngle!==void 0?c.spot.innerConeAngle:0,c.spot.outerConeAngle=c.spot.outerConeAngle!==void 0?c.spot.outerConeAngle:Math.PI/4,l.angle=c.spot.outerConeAngle,l.penumbra=1-c.spot.innerConeAngle/c.spot.outerConeAngle,l.target.position.set(0,0,-1),l.add(l.target);break;default:throw new Error("THREE.GLTFLoader: Unexpected light type: "+c.type)}return l.position.set(0,0,0),Ns(l,c),c.intensity!==void 0&&(l.intensity=c.intensity),l.name=t.createUniqueName(c.name||"light_"+e),s=Promise.resolve(l),t.cache.add(n,s),s}getDependency(e,t){if(e==="light")return this._loadLight(t)}createNodeAttachment(e){let t=this,n=this.parser,r=n.json.nodes[e],o=(r.extensions&&r.extensions[this.name]||{}).light;return o===void 0?null:this._loadLight(o).then(function(c){return n._getNodeRef(t.cache,o,c)})}},zd=class{constructor(){this.name=Lt.KHR_MATERIALS_UNLIT}getMaterialType(){return Ci}extendParams(e,t,n){let s=[];e.color=new at(1,1,1),e.opacity=1;let r=t.pbrMetallicRoughness;if(r){if(Array.isArray(r.baseColorFactor)){let a=r.baseColorFactor;e.color.setRGB(a[0],a[1],a[2],Qn),e.opacity=a[3]}r.baseColorTexture!==void 0&&s.push(n.assignTexture(e,"map",r.baseColorTexture,tn))}return Promise.all(s)}},Hd=class{constructor(e){this.parser=e,this.name=Lt.KHR_MATERIALS_EMISSIVE_STRENGTH}extendMaterialParams(e,t){let n=vn(this.parser,e,this.name);return n===null||n.emissiveStrength!==void 0&&(t.emissiveIntensity=n.emissiveStrength),Promise.resolve()}},Gd=class{constructor(e){this.parser=e,this.name=Lt.KHR_MATERIALS_CLEARCOAT}getMaterialType(e){return vn(this.parser,e,this.name)!==null?jn:null}extendMaterialParams(e,t){let n=vn(this.parser,e,this.name);if(n===null)return Promise.resolve();let s=[];if(n.clearcoatFactor!==void 0&&(t.clearcoat=n.clearcoatFactor),n.clearcoatTexture!==void 0&&s.push(this.parser.assignTexture(t,"clearcoatMap",n.clearcoatTexture)),n.clearcoatRoughnessFactor!==void 0&&(t.clearcoatRoughness=n.clearcoatRoughnessFactor),n.clearcoatRoughnessTexture!==void 0&&s.push(this.parser.assignTexture(t,"clearcoatRoughnessMap",n.clearcoatRoughnessTexture)),n.clearcoatNormalTexture!==void 0&&(s.push(this.parser.assignTexture(t,"clearcoatNormalMap",n.clearcoatNormalTexture)),n.clearcoatNormalTexture.scale!==void 0)){let r=n.clearcoatNormalTexture.scale;t.clearcoatNormalScale=new ut(r,r)}return Promise.all(s)}},Vd=class{constructor(e){this.parser=e,this.name=Lt.KHR_MATERIALS_DIFFUSE_ROUGHNESS}getMaterialType(e){return vn(this.parser,e,this.name)!==null?jn:null}extendMaterialParams(e,t){let n=vn(this.parser,e,this.name);if(n===null)return Promise.resolve();let s=[];return t.diffuseRoughness=n.diffuseRoughnessFactor!==void 0?n.diffuseRoughnessFactor:0,n.diffuseRoughnessTexture!==void 0&&s.push(this.parser.assignTexture(t,"diffuseRoughnessMap",n.diffuseRoughnessTexture)),Promise.all(s)}},Wd=class{constructor(e){this.parser=e,this.name=Lt.KHR_MATERIALS_DISPERSION}getMaterialType(e){return vn(this.parser,e,this.name)!==null?jn:null}extendMaterialParams(e,t){let n=vn(this.parser,e,this.name);return n===null||(t.dispersion=n.dispersion!==void 0?n.dispersion:0),Promise.resolve()}},qd=class{constructor(e){this.parser=e,this.name=Lt.KHR_MATERIALS_IRIDESCENCE}getMaterialType(e){return vn(this.parser,e,this.name)!==null?jn:null}extendMaterialParams(e,t){let n=vn(this.parser,e,this.name);if(n===null)return Promise.resolve();let s=[];return n.iridescenceFactor!==void 0&&(t.iridescence=n.iridescenceFactor),n.iridescenceTexture!==void 0&&s.push(this.parser.assignTexture(t,"iridescenceMap",n.iridescenceTexture)),n.iridescenceIor!==void 0&&(t.iridescenceIOR=n.iridescenceIor),n.iridescenceThicknessMinimum!==void 0&&(t.iridescenceThicknessMinimum=n.iridescenceThicknessMinimum),n.iridescenceThicknessMaximum!==void 0&&(t.iridescenceThicknessMaximum=n.iridescenceThicknessMaximum),n.iridescenceThicknessTexture!==void 0&&s.push(this.parser.assignTexture(t,"iridescenceThicknessMap",n.iridescenceThicknessTexture)),Promise.all(s)}},Xd=class{constructor(e){this.parser=e,this.name=Lt.KHR_MATERIALS_SHEEN}getMaterialType(e){return vn(this.parser,e,this.name)!==null?jn:null}extendMaterialParams(e,t){let n=vn(this.parser,e,this.name);if(n===null)return Promise.resolve();let s=[];if(t.sheenColor=new at(0,0,0),t.sheenRoughness=0,t.sheen=1,n.sheenColorFactor!==void 0){let r=n.sheenColorFactor;t.sheenColor.setRGB(r[0],r[1],r[2],Qn)}return n.sheenRoughnessFactor!==void 0&&(t.sheenRoughness=n.sheenRoughnessFactor),n.sheenColorTexture!==void 0&&s.push(this.parser.assignTexture(t,"sheenColorMap",n.sheenColorTexture,tn)),n.sheenRoughnessTexture!==void 0&&s.push(this.parser.assignTexture(t,"sheenRoughnessMap",n.sheenRoughnessTexture)),Promise.all(s)}},jd=class{constructor(e){this.parser=e,this.name=Lt.KHR_MATERIALS_TRANSMISSION}getMaterialType(e){return vn(this.parser,e,this.name)!==null?jn:null}extendMaterialParams(e,t){let n=vn(this.parser,e,this.name);if(n===null)return Promise.resolve();let s=[];return n.transmissionFactor!==void 0&&(t.transmission=n.transmissionFactor),n.transmissionTexture!==void 0&&s.push(this.parser.assignTexture(t,"transmissionMap",n.transmissionTexture)),Promise.all(s)}},Kd=class{constructor(e){this.parser=e,this.name=Lt.KHR_MATERIALS_VOLUME}getMaterialType(e){return vn(this.parser,e,this.name)!==null?jn:null}extendMaterialParams(e,t){let n=vn(this.parser,e,this.name);if(n===null)return Promise.resolve();let s=[];t.thickness=n.thicknessFactor!==void 0?n.thicknessFactor:0,n.thicknessTexture!==void 0&&s.push(this.parser.assignTexture(t,"thicknessMap",n.thicknessTexture)),t.attenuationDistance=n.attenuationDistance||1/0;let r=n.attenuationColor||[1,1,1];return t.attenuationColor=new at().setRGB(r[0],r[1],r[2],Qn),Promise.all(s)}},Yd=class{constructor(e){this.parser=e,this.name=Lt.KHR_MATERIALS_IOR}getMaterialType(e){return vn(this.parser,e,this.name)!==null?jn:null}extendMaterialParams(e,t){let n=vn(this.parser,e,this.name);return n===null||(t.ior=n.ior!==void 0?n.ior:1.5,t.ior===0&&(t.ior=1e3)),Promise.resolve()}},Jd=class{constructor(e){this.parser=e,this.name=Lt.KHR_MATERIALS_SPECULAR}getMaterialType(e){return vn(this.parser,e,this.name)!==null?jn:null}extendMaterialParams(e,t){let n=vn(this.parser,e,this.name);if(n===null)return Promise.resolve();let s=[];t.specularIntensity=n.specularFactor!==void 0?n.specularFactor:1,n.specularTexture!==void 0&&s.push(this.parser.assignTexture(t,"specularIntensityMap",n.specularTexture));let r=n.specularColorFactor||[1,1,1];return t.specularColor=new at().setRGB(r[0],r[1],r[2],Qn),n.specularColorTexture!==void 0&&s.push(this.parser.assignTexture(t,"specularColorMap",n.specularColorTexture,tn)),Promise.all(s)}},Zd=class{constructor(e){this.parser=e,this.name=Lt.EXT_MATERIALS_BUMP}getMaterialType(e){return vn(this.parser,e,this.name)!==null?jn:null}extendMaterialParams(e,t){let n=vn(this.parser,e,this.name);if(n===null)return Promise.resolve();let s=[];return t.bumpScale=n.bumpFactor!==void 0?n.bumpFactor:1,n.bumpTexture!==void 0&&s.push(this.parser.assignTexture(t,"bumpMap",n.bumpTexture)),Promise.all(s)}},$d=class{constructor(e){this.parser=e,this.name=Lt.KHR_MATERIALS_ANISOTROPY}getMaterialType(e){return vn(this.parser,e,this.name)!==null?jn:null}extendMaterialParams(e,t){let n=vn(this.parser,e,this.name);if(n===null)return Promise.resolve();let s=[];return n.anisotropyStrength!==void 0&&(t.anisotropy=n.anisotropyStrength),n.anisotropyRotation!==void 0&&(t.anisotropyRotation=n.anisotropyRotation),n.anisotropyTexture!==void 0&&s.push(this.parser.assignTexture(t,"anisotropyMap",n.anisotropyTexture)),Promise.all(s)}},Qd=class{constructor(e){this.parser=e,this.name=Lt.KHR_TEXTURE_BASISU}loadTexture(e){let t=this.parser,n=t.json,s=n.textures[e];if(!s.extensions||!s.extensions[this.name])return null;let r=s.extensions[this.name],a=t.options.ktx2Loader;if(!a){if(n.extensionsRequired&&n.extensionsRequired.indexOf(this.name)>=0)throw new Error("THREE.GLTFLoader: setKTX2Loader must be called before loading KTX2 textures");return null}return t.loadTextureImage(e,r.source,a)}},e0=class{constructor(e){this.parser=e,this.name=Lt.EXT_TEXTURE_WEBP}loadTexture(e){let t=this.name,n=this.parser,s=n.json,r=s.textures[e];if(!r.extensions||!r.extensions[t])return null;let a=r.extensions[t],o=s.images[a.source],c=n.textureLoader;if(o.uri){let l=n.options.manager.getHandler(o.uri);l!==null&&(c=l)}return n.loadTextureImage(e,a.source,c)}},t0=class{constructor(e){this.parser=e,this.name=Lt.EXT_TEXTURE_AVIF}loadTexture(e){let t=this.name,n=this.parser,s=n.json,r=s.textures[e];if(!r.extensions||!r.extensions[t])return null;let a=r.extensions[t],o=s.images[a.source],c=n.textureLoader;if(o.uri){let l=n.options.manager.getHandler(o.uri);l!==null&&(c=l)}return n.loadTextureImage(e,a.source,c)}},Iu=class{constructor(e,t){this.name=t,this.parser=e}loadBufferView(e){let t=this.parser.json,n=t.bufferViews[e];if(n.extensions&&n.extensions[this.name]){let s=n.extensions[this.name],r=this.parser.getDependency("buffer",s.buffer),a=this.parser.options.meshoptDecoder;if(!a||!a.supported){if(t.extensionsRequired&&t.extensionsRequired.indexOf(this.name)>=0)throw new Error("THREE.GLTFLoader: setMeshoptDecoder must be called before loading compressed files");return null}return r.then(function(o){let c=s.byteOffset||0,l=s.byteLength||0,h=s.count,u=s.byteStride,f=new Uint8Array(o,c,l);return a.decodeGltfBufferAsync?a.decodeGltfBufferAsync(h,u,f,s.mode,s.filter).then(function(d){return d.buffer}):a.ready.then(function(){let d=new ArrayBuffer(h*u);return a.decodeGltfBuffer(new Uint8Array(d),h,u,f,s.mode,s.filter),d})})}else return null}},n0=class{constructor(e){this.name=Lt.EXT_MESH_GPU_INSTANCING,this.parser=e}createNodeMesh(e){let t=this.parser.json,n=t.nodes[e];if(!n.extensions||!n.extensions[this.name]||n.mesh===void 0)return null;let s=t.meshes[n.mesh];for(let l of s.primitives)if(l.mode!==ts.TRIANGLES&&l.mode!==ts.TRIANGLE_STRIP&&l.mode!==ts.TRIANGLE_FAN&&l.mode!==void 0)return null;let a=n.extensions[this.name].attributes,o=[],c={};for(let l in a)o.push(this.parser.getDependency("accessor",a[l]).then(h=>(c[l]=h,c[l])));return o.length<1?null:(o.push(this.parser.createNodeMesh(e)),Promise.all(o).then(l=>{let h=l.pop(),u=h.isGroup?h.children:[h],f=l[0].count,d=[];for(let m of u){let x=new $e,g=new U,p=new sn,b=new U(1,1,1),y=new fs(m.geometry,m.material,f);for(let S=0;S<f;S++)c.TRANSLATION&&g.fromBufferAttribute(c.TRANSLATION,S),c.ROTATION&&p.fromBufferAttribute(c.ROTATION,S),c.SCALE&&b.fromBufferAttribute(c.SCALE,S),y.setMatrixAt(S,x.compose(g,p,b));let _=null;for(let S in c)if(S==="_COLOR_0"){let T=c[S];y.instanceColor=new us(T.array,T.itemSize,T.normalized)}else if(S!=="TRANSLATION"&&S!=="ROTATION"&&S!=="SCALE"){if(_===null){let v=y.geometry;_=new Jt,_.name=v.name;for(let w in v.attributes)_.setAttribute(w,v.attributes[w]);for(let w in v.morphAttributes)_.morphAttributes[w]=v.morphAttributes[w];v.index!==null&&_.setIndex(v.index),_.morphTargetsRelative=v.morphTargetsRelative;for(let w of v.groups)_.addGroup(w.start,w.count,w.materialIndex);v.boundingBox!==null&&(_.boundingBox=v.boundingBox.clone()),v.boundingSphere!==null&&(_.boundingSphere=v.boundingSphere.clone()),_.drawRange.start=v.drawRange.start,_.drawRange.count=v.drawRange.count,_.userData=Object.assign({},v.userData),y.geometry=_}let T=c[S];_.setAttribute(S,new us(T.array,T.itemSize,T.normalized))}gn.prototype.copy.call(y,m),this.parser.assignFinalMaterial(y),d.push(y)}return h.isGroup?(h.clear(),h.add(...d),h):d[0]}))}},_g="glTF",rl=12,gg={JSON:1313821514,BIN:5130562},i0=class{constructor(e){this.name=Lt.KHR_BINARY_GLTF,this.content=null,this.body=null;let t=new DataView(e,0,rl),n=new TextDecoder;if(this.header={magic:n.decode(new Uint8Array(e.slice(0,4))),version:t.getUint32(4,!0),length:t.getUint32(8,!0)},this.header.magic!==_g)throw new Error("THREE.GLTFLoader: Unsupported glTF-Binary header.");if(this.header.version<2)throw new Error("THREE.GLTFLoader: Legacy binary file detected.");let s=this.header.length-rl,r=new DataView(e,rl),a=0;for(;a<s;){let o=r.getUint32(a,!0);a+=4;let c=r.getUint32(a,!0);if(a+=4,c===gg.JSON){let l=new Uint8Array(e,rl+a,o);this.content=n.decode(l)}else if(c===gg.BIN){let l=rl+a;this.body=e.slice(l,l+o)}a+=o}if(this.content===null)throw new Error("THREE.GLTFLoader: JSON content not found.")}},s0=class{constructor(e,t){if(!t)throw new Error("THREE.GLTFLoader: No DRACOLoader instance provided.");this.name=Lt.KHR_DRACO_MESH_COMPRESSION,this.json=e,this.dracoLoader=t,this.dracoLoader.preload()}decodePrimitive(e,t){let n=this.json,s=this.dracoLoader,r=e.extensions[this.name].bufferView,a=e.extensions[this.name].attributes,o={},c={},l={};for(let h in a){let u=c0[h]||h.toLowerCase();o[u]=a[h]}for(let h in e.attributes){let u=c0[h]||h.toLowerCase();if(a[h]!==void 0){let f=n.accessors[e.attributes[h]],d=Qo[f.componentType];l[u]=d.name,c[u]=f.normalized===!0}}return t.getDependency("bufferView",r).then(function(h){return new Promise(function(u,f){s.decodeDracoFile(h,function(d){for(let m in d.attributes){let x=d.attributes[m],g=c[m];g!==void 0&&(x.normalized=g)}u(d)},o,l,Qn,f)})})}},r0=class{constructor(){this.name=Lt.KHR_TEXTURE_TRANSFORM}extendTexture(e,t){if((t.texCoord===void 0||t.texCoord===e.channel)&&t.offset===void 0&&t.rotation===void 0&&t.scale===void 0)return e;if(e=e.clone(),t.texCoord!==void 0&&(e.channel=t.texCoord),t.offset!==void 0&&e.offset.fromArray(t.offset),t.rotation!==void 0&&(e.rotation=t.rotation),t.scale!==void 0&&e.repeat.fromArray(t.scale),t.rotation!==void 0){let n=Math.cos(e.rotation),s=Math.sin(e.rotation);e.matrix.set(e.repeat.x*n,e.repeat.y*s,e.offset.x,-e.repeat.x*s,e.repeat.y*n,e.offset.y,0,0,1),e.matrixAutoUpdate=!1}return e.needsUpdate=!0,e}},a0=class{constructor(){this.name=Lt.KHR_MESH_QUANTIZATION}},Du=class extends Cs{constructor(e,t,n,s){super(e,t,n,s)}copySampleValue_(e){let t=this.resultBuffer,n=this.sampleValues,s=this.valueSize,r=e*s*3+s;for(let a=0;a!==s;a++)t[a]=n[r+a];return t}interpolate_(e,t,n,s){let r=this.resultBuffer,a=this.sampleValues,o=this.valueSize,c=o*2,l=o*3,h=s-t,u=(n-t)/h,f=u*u,d=f*u,m=e*l,x=m-l,g=-2*d+3*f,p=d-f,b=1-g,y=p-f+u;for(let _=0;_!==o;_++){let S=a[x+_+o],T=a[x+_+c]*h,v=a[m+_+o],w=a[m+_]*h;r[_]=b*S+y*T+g*v+p*w}return r}},rM=new sn,o0=class extends Du{interpolate_(e,t,n,s){let r=super.interpolate_(e,t,n,s);return rM.fromArray(r).normalize().toArray(r),r}},ts={FLOAT:5126,FLOAT_MAT3:35675,FLOAT_MAT4:35676,FLOAT_VEC2:35664,FLOAT_VEC3:35665,FLOAT_VEC4:35666,LINEAR:9729,REPEAT:10497,SAMPLER_2D:35678,POINTS:0,LINES:1,LINE_LOOP:2,LINE_STRIP:3,TRIANGLES:4,TRIANGLE_STRIP:5,TRIANGLE_FAN:6,UNSIGNED_BYTE:5121,UNSIGNED_SHORT:5123},Qo={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array},bg={9728:nn,9729:Bt,9984:kh,9985:qo,9986:Ca,9987:kn},xg={33071:Wn,33648:Ao,10497:qn},Ud={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT2:4,MAT3:9,MAT4:16},c0={POSITION:"position",NORMAL:"normal",TANGENT:"tangent",TEXCOORD_0:"uv",TEXCOORD_1:"uv1",TEXCOORD_2:"uv2",TEXCOORD_3:"uv3",COLOR_0:"color",WEIGHTS_0:"skinWeight",JOINTS_0:"skinIndex"},Wr={scale:"scale",translation:"position",rotation:"quaternion",weights:"morphTargetInfluences"},aM={CUBICSPLINE:void 0,LINEAR:ga,STEP:ma},Od={OPAQUE:"OPAQUE",MASK:"MASK",BLEND:"BLEND"};function oM(i){return i.DefaultMaterial===void 0&&(i.DefaultMaterial=new ei({color:16777215,emissive:0,metalness:1,roughness:1,transparent:!1,depthTest:!0,side:Is})),i.DefaultMaterial}function Da(i,e,t){for(let n in t.extensions)i[n]===void 0&&(e.userData.gltfExtensions=e.userData.gltfExtensions||{},e.userData.gltfExtensions[n]=t.extensions[n])}function Ns(i,e){e.extras!==void 0&&(typeof e.extras=="object"?Object.assign(i.userData,e.extras):console.warn("THREE.GLTFLoader: Ignoring primitive type .extras, "+e.extras))}function cM(i,e,t){let n=!1,s=!1,r=!1;for(let l=0,h=e.length;l<h;l++){let u=e[l];if(u.POSITION!==void 0&&(n=!0),u.NORMAL!==void 0&&(s=!0),u.COLOR_0!==void 0&&(r=!0),n&&s&&r)break}if(!n&&!s&&!r)return Promise.resolve(i);let a=[],o=[],c=[];for(let l=0,h=e.length;l<h;l++){let u=e[l];if(n){let f=u.POSITION!==void 0?t.getDependency("accessor",u.POSITION):i.attributes.position;a.push(f)}if(s){let f=u.NORMAL!==void 0?t.getDependency("accessor",u.NORMAL):i.attributes.normal;o.push(f)}if(r){let f=u.COLOR_0!==void 0?t.getDependency("accessor",u.COLOR_0):i.attributes.color;c.push(f)}}return Promise.all([Promise.all(a),Promise.all(o),Promise.all(c)]).then(function(l){let h=l[0],u=l[1],f=l[2];return n&&(i.morphAttributes.position=h),s&&(i.morphAttributes.normal=u),r&&(i.morphAttributes.color=f),i.morphTargetsRelative=!0,i})}function lM(i,e){if(i.updateMorphTargets(),e.weights!==void 0)for(let t=0,n=e.weights.length;t<n;t++)i.morphTargetInfluences[t]=e.weights[t];if(e.extras&&Array.isArray(e.extras.targetNames)){let t=e.extras.targetNames;if(i.morphTargetInfluences.length===t.length){i.morphTargetDictionary={};for(let n=0,s=t.length;n<s;n++)i.morphTargetDictionary[t[n]]=n}else console.warn("THREE.GLTFLoader: Invalid extras.targetNames length. Ignoring names.")}}function hM(i){let e,t=i.extensions&&i.extensions[Lt.KHR_DRACO_MESH_COMPRESSION];if(t?e="draco:"+t.bufferView+":"+t.indices+":"+Bd(t.attributes):e=i.indices+":"+Bd(i.attributes)+":"+i.mode,i.targets!==void 0)for(let n=0,s=i.targets.length;n<s;n++)e+=":"+Bd(i.targets[n]);return e}function Bd(i){let e="",t=Object.keys(i).sort();for(let n=0,s=t.length;n<s;n++)e+=t[n]+":"+i[t[n]]+";";return e}function l0(i){switch(i){case Int8Array:return 1/127;case Uint8Array:return 1/255;case Int16Array:return 1/32767;case Uint16Array:return 1/65535;default:throw new Error("THREE.GLTFLoader: Unsupported normalized accessor component type.")}}function uM(i){return i.search(/\.jpe?g($|\?)/i)>0||i.search(/^data\:image\/jpeg/)===0?"image/jpeg":i.search(/\.webp($|\?)/i)>0||i.search(/^data\:image\/webp/)===0?"image/webp":i.search(/\.ktx2($|\?)/i)>0||i.search(/^data\:image\/ktx2/)===0?"image/ktx2":"image/png"}var fM=new $e,h0=class{constructor(e={},t={}){this.json=e,this.extensions={},this.plugins={},this.options=t,this.cache=new sM,this.associations=new Map,this.primitiveCache={},this.nodeCache={},this.meshCache={refs:{},uses:{}},this.cameraCache={refs:{},uses:{}},this.lightCache={refs:{},uses:{}},this.sourceCache={},this.textureCache={},this.nodeNamesUsed={};let n=!1,s=-1,r=!1,a=-1;if(typeof navigator<"u"&&typeof navigator.userAgent<"u"){let o=navigator.userAgent;n=/^((?!chrome|android).)*safari/i.test(o)===!0;let c=o.match(/Version\/(\d+)/);s=n&&c?parseInt(c[1],10):-1,r=o.indexOf("Firefox")>-1,a=r?o.match(/Firefox\/([0-9]+)\./)[1]:-1}typeof createImageBitmap>"u"||n&&s<17||r&&a<98?(this.textureLoader=new wa(this.options.manager),this.textureLoader.setPriority(this.options.priority),this.textureLoader.setCache(this.options.cache)):(this.textureLoader=new Xc(this.options.manager),this.textureLoader.setPriority(this.options.priority),this.textureLoader.setCache(this.options.cache)),this.textureLoader.setCrossOrigin(this.options.crossOrigin),this.textureLoader.setWithCredentials(this.options.withCredentials),this.textureLoader.setRequestHeader(this.options.requestHeader),this.fileLoader=new Bo(this.options.manager),this.fileLoader.setPriority(this.options.priority),this.fileLoader.setCache(this.options.cache),this.fileLoader.setResponseType("arraybuffer"),(this.options.withCredentials||this.options.crossOrigin==="use-credentials")&&this.fileLoader.setWithCredentials(!0)}setExtensions(e){this.extensions=e}setPlugins(e){this.plugins=e}parse(e,t){let n=this,s=this.json,r=this.extensions;this.cache.removeAll(),this.nodeCache={},this._invokeAll(function(a){return a._markDefs&&a._markDefs()}),Promise.all(this._invokeAll(function(a){return a.beforeRoot&&a.beforeRoot()})).then(function(){return Promise.all([n.getDependencies("scene"),n.getDependencies("animation"),n.getDependencies("camera")])}).then(function(a){let o={scene:a[0][s.scene||0],scenes:a[0],animations:a[1],cameras:a[2],asset:s.asset,parser:n,userData:{}};return Da(r,o,s),Ns(o,s),Promise.all(n._invokeAll(function(c){return c.afterRoot&&c.afterRoot(o)})).then(function(){for(let c of o.scenes)c.updateMatrixWorld();e(o)})}).catch(t)}_markDefs(){let e=this.json.nodes||[],t=this.json.skins||[],n=this.json.meshes||[];for(let s=0,r=t.length;s<r;s++){let a=t[s].joints;for(let o=0,c=a.length;o<c;o++)e[a[o]].isBone=!0}for(let s=0,r=e.length;s<r;s++){let a=e[s];a.mesh!==void 0&&(this._addNodeRef(this.meshCache,a.mesh),a.skin!==void 0&&(n[a.mesh].isSkinnedMesh=!0)),a.camera!==void 0&&this._addNodeRef(this.cameraCache,a.camera)}}_addNodeRef(e,t){t!==void 0&&(e.refs[t]===void 0&&(e.refs[t]=e.uses[t]=0),e.refs[t]++)}_getNodeRef(e,t,n){if(e.refs[t]<=1)return n;let s=n.clone(),r=(a,o)=>{let c=this.associations.get(a);c!=null&&this.associations.set(o,c);for(let[l,h]of a.children.entries())r(h,o.children[l])};return r(n,s),s.name+="_instance_"+e.uses[t]++,s}_invokeOne(e){let t=Object.values(this.plugins);t.push(this);for(let n=0;n<t.length;n++){let s=e(t[n]);if(s)return s}return null}_invokeAll(e){let t=Object.values(this.plugins);t.unshift(this);let n=[];for(let s=0;s<t.length;s++){let r=e(t[s]);r&&n.push(r)}return n}getDependency(e,t){let n=e+":"+t,s=this.cache.get(n);if(!s){switch(e){case"scene":s=this.loadScene(t);break;case"node":s=this._invokeOne(function(r){return r.loadNode&&r.loadNode(t)});break;case"mesh":s=this._invokeOne(function(r){return r.loadMesh&&r.loadMesh(t)});break;case"accessor":s=this.loadAccessor(t);break;case"bufferView":s=this._invokeOne(function(r){return r.loadBufferView&&r.loadBufferView(t)});break;case"buffer":s=this.loadBuffer(t);break;case"material":s=this._invokeOne(function(r){return r.loadMaterial&&r.loadMaterial(t)});break;case"texture":s=this._invokeOne(function(r){return r.loadTexture&&r.loadTexture(t)});break;case"skin":s=this.loadSkin(t);break;case"animation":s=this._invokeOne(function(r){return r.loadAnimation&&r.loadAnimation(t)});break;case"camera":s=this.loadCamera(t);break;default:if(s=this._invokeOne(function(r){return r!=this&&r.getDependency&&r.getDependency(e,t)}),!s)throw new Error("Unknown type: "+e);break}this.cache.add(n,s)}return s}getDependencies(e){let t=this.cache.get(e);if(!t){let n=this,s=this.json[e+(e==="mesh"?"es":"s")]||[];t=Promise.all(s.map(function(r,a){return n.getDependency(e,a)})),this.cache.add(e,t)}return t}loadBuffer(e){let t=this.json.buffers[e],n=this.fileLoader;if(t.type&&t.type!=="arraybuffer")throw new Error("THREE.GLTFLoader: "+t.type+" buffer type is not supported.");if(t.uri===void 0&&e===0)return Promise.resolve(this.extensions[Lt.KHR_BINARY_GLTF].body);let s=this.options;return new Promise(function(r,a){n.load(fr.resolveURL(t.uri,s.path),r,void 0,function(){a(new Error('THREE.GLTFLoader: Failed to load buffer "'+t.uri+'".'))})})}loadBufferView(e){let t=this.json.bufferViews[e];return this.getDependency("buffer",t.buffer).then(function(n){let s=t.byteLength||0,r=t.byteOffset||0;return n.slice(r,r+s)})}loadAccessor(e){let t=this,n=this.json,s=this.json.accessors[e];if(s.bufferView===void 0&&s.sparse===void 0){let a=Ud[s.type],o=Qo[s.componentType],c=s.normalized===!0,l=new o(s.count*a);return Promise.resolve(new zt(l,a,c))}let r=[];return s.bufferView!==void 0?r.push(this.getDependency("bufferView",s.bufferView)):r.push(null),s.sparse!==void 0&&(r.push(this.getDependency("bufferView",s.sparse.indices.bufferView)),r.push(this.getDependency("bufferView",s.sparse.values.bufferView))),Promise.all(r).then(function(a){let o=a[0],c=Ud[s.type],l=Qo[s.componentType],h=l.BYTES_PER_ELEMENT,u=h*c,f=s.byteOffset||0,d=s.bufferView!==void 0?n.bufferViews[s.bufferView].byteStride:void 0,m=s.normalized===!0,x,g;if(d&&d!==u){let p=Math.floor(f/d),b="InterleavedBuffer:"+s.bufferView+":"+s.componentType+":"+p+":"+s.count,y=t.cache.get(b);y||(x=new l(o,p*d,s.count*d/h),y=new va(x,d/h),t.cache.add(b,y)),g=new kr(y,c,f%d/h,m)}else o===null?x=new l(s.count*c):x=new l(o,f,s.count*c),g=new zt(x,c,m);if(s.sparse!==void 0){let p=Ud.SCALAR,b=Qo[s.sparse.indices.componentType],y=s.sparse.indices.byteOffset||0,_=s.sparse.values.byteOffset||0,S=new b(a[1],y,s.sparse.count*p),T=new l(a[2],_,s.sparse.count*c);o!==null&&(g=new zt(g.array.slice(),g.itemSize,g.normalized)),g.normalized=!1;for(let v=0,w=S.length;v<w;v++){let F=S[v];if(g.setX(F,T[v*c]),c>=2&&g.setY(F,T[v*c+1]),c>=3&&g.setZ(F,T[v*c+2]),c>=4&&g.setW(F,T[v*c+3]),c>=5)throw new Error("THREE.GLTFLoader: Unsupported itemSize in sparse BufferAttribute.")}g.normalized=m}return g})}loadTexture(e){let t=this.json,n=this.options,r=t.textures[e].source,a=t.images[r],o=this.textureLoader;if(a.uri){let c=n.manager.getHandler(a.uri);c!==null&&(o=c)}return this.loadTextureImage(e,r,o)}loadTextureImage(e,t,n){let s=this,r=this.json,a=r.textures[e],o=r.images[t],c=(o.uri||o.bufferView)+":"+a.sampler;if(this.textureCache[c])return this.textureCache[c];let l=this.loadImageSource(t,n).then(function(h){h.flipY=!1,h.name=a.name||o.name||"",h.name===""&&typeof o.uri=="string"&&o.uri.startsWith("data:image/")===!1&&(h.name=o.uri);let f=(r.samplers||{})[a.sampler]||{};return h.magFilter=bg[f.magFilter]||Bt,h.minFilter=bg[f.minFilter]||kn,h.wrapS=xg[f.wrapS]||qn,h.wrapT=xg[f.wrapT]||qn,h.generateMipmaps=!h.isCompressedTexture&&h.minFilter!==nn&&h.minFilter!==Bt,s.associations.set(h,{textures:e}),h}).catch(function(){return null});return this.textureCache[c]=l,l}loadImageSource(e,t){let n=this,s=this.json,r=this.options;if(this.sourceCache[e]!==void 0)return this.sourceCache[e].then(f=>f.clone());let a=s.images[e],o=self.URL||self.webkitURL,c=a.uri||"",l=!1,h;if(t.isKTX2Loader===!0&&a.bufferView!==void 0)h=n.getDependency("bufferView",a.bufferView).then(function(f){return new Promise(function(d,m){t.parse(f,d,m)})});else{if(a.bufferView!==void 0)c=n.getDependency("bufferView",a.bufferView).then(function(f){l=!0;let d=new Blob([f],{type:a.mimeType});return c=o.createObjectURL(d),c});else if(a.uri===void 0)throw new Error("THREE.GLTFLoader: Image "+e+" is missing URI and bufferView");h=Promise.resolve(c).then(function(f){return new Promise(function(d,m){let x=d;t.isImageBitmapLoader===!0&&(x=function(g){let p=new Xn(g);p.needsUpdate=!0,d(p)}),t.load(fr.resolveURL(f,r.path),x,void 0,m)})})}let u=h.then(function(f){return l===!0&&o.revokeObjectURL(c),Ns(f,a),f.userData.mimeType=a.mimeType||uM(a.uri),f}).catch(function(f){throw console.error("THREE.GLTFLoader: Couldn't load texture",c),f});return this.sourceCache[e]=u,u}assignTexture(e,t,n,s){let r=this;return this.getDependency("texture",n.index).then(function(a){if(!a)return null;if(n.texCoord!==void 0&&n.texCoord>0&&(a=a.clone(),a.channel=n.texCoord),r.extensions[Lt.KHR_TEXTURE_TRANSFORM]){let o=n.extensions!==void 0?n.extensions[Lt.KHR_TEXTURE_TRANSFORM]:void 0;if(o){let c=r.associations.get(a);a=r.extensions[Lt.KHR_TEXTURE_TRANSFORM].extendTexture(a,o),r.associations.set(a,c)}}return s!==void 0&&(a.colorSpace=s),e[t]=a,a})}assignFinalMaterial(e){let t=e.geometry,n=e.material,s=t.attributes.tangent===void 0,r=t.attributes.color!==void 0,a=t.attributes.normal===void 0;if(e.isPoints){let o="PointsMaterial:"+n.uuid,c=this.cache.get(o);c||(c=new Uo,Si.prototype.copy.call(c,n),c.color.copy(n.color),c.map=n.map,c.sizeAttenuation=!1,this.cache.add(o,c)),n=c}else if(e.isLine){let o="LineBasicMaterial:"+n.uuid,c=this.cache.get(o);c||(c=new No,Si.prototype.copy.call(c,n),c.color.copy(n.color),c.map=n.map,this.cache.add(o,c)),n=c}if(s||r||a){let o="ClonedMaterial:"+n.uuid+":";s&&(o+="derivative-tangents:"),r&&(o+="vertex-colors:"),a&&(o+="flat-shading:");let c=this.cache.get(o);c||(c=n.clone(),r&&(c.vertexColors=!0),a&&(c.flatShading=!0),s&&(c.normalScale&&(c.normalScale.y*=-1),c.clearcoatNormalScale&&(c.clearcoatNormalScale.y*=-1)),this.cache.add(o,c),this.associations.set(c,this.associations.get(n))),n=c}e.material=n}getMaterialType(){return ei}loadMaterial(e){let t=this,n=this.json,s=this.extensions,r=n.materials[e],a,o={},c=r.extensions||{},l=[];if(c[Lt.KHR_MATERIALS_UNLIT]){let u=s[Lt.KHR_MATERIALS_UNLIT];a=u.getMaterialType(),l.push(u.extendParams(o,r,t))}else{let u=r.pbrMetallicRoughness||{};if(o.color=new at(1,1,1),o.opacity=1,Array.isArray(u.baseColorFactor)){let f=u.baseColorFactor;o.color.setRGB(f[0],f[1],f[2],Qn),o.opacity=f[3]}u.baseColorTexture!==void 0&&l.push(t.assignTexture(o,"map",u.baseColorTexture,tn)),o.metalness=u.metallicFactor!==void 0?u.metallicFactor:1,o.roughness=u.roughnessFactor!==void 0?u.roughnessFactor:1,u.metallicRoughnessTexture!==void 0&&(l.push(t.assignTexture(o,"metalnessMap",u.metallicRoughnessTexture)),l.push(t.assignTexture(o,"roughnessMap",u.metallicRoughnessTexture))),a=this._invokeOne(function(f){return f.getMaterialType&&f.getMaterialType(e)}),l.push(Promise.all(this._invokeAll(function(f){return f.extendMaterialParams&&f.extendMaterialParams(e,o)})))}r.doubleSided===!0&&(o.side=Dn);let h=r.alphaMode||Od.OPAQUE;if(h===Od.BLEND?(o.transparent=!0,o.depthWrite=!1):(o.transparent=!1,h===Od.MASK&&(o.alphaTest=r.alphaCutoff!==void 0?r.alphaCutoff:.5)),r.normalTexture!==void 0&&a!==Ci&&(l.push(t.assignTexture(o,"normalMap",r.normalTexture)),o.normalScale=new ut(1,1),r.normalTexture.scale!==void 0)){let u=r.normalTexture.scale;o.normalScale.set(u,u)}if(r.occlusionTexture!==void 0&&a!==Ci&&(l.push(t.assignTexture(o,"aoMap",r.occlusionTexture)),r.occlusionTexture.strength!==void 0&&(o.aoMapIntensity=r.occlusionTexture.strength)),r.emissiveFactor!==void 0&&a!==Ci){let u=r.emissiveFactor;o.emissive=new at().setRGB(u[0],u[1],u[2],Qn)}return r.emissiveTexture!==void 0&&a!==Ci&&l.push(t.assignTexture(o,"emissiveMap",r.emissiveTexture,tn)),Promise.all(l).then(function(){let u=new a(o);return r.name&&(u.name=r.name),Ns(u,r),t.associations.set(u,{materials:e}),r.extensions&&Da(s,u,r),u})}createUniqueName(e){let t=en.sanitizeNodeName(e||"");return t in this.nodeNamesUsed?t+"_"+ ++this.nodeNamesUsed[t]:(this.nodeNamesUsed[t]=0,t)}loadGeometries(e){let t=this,n=this.extensions,s=this.primitiveCache;function r(o){return n[Lt.KHR_DRACO_MESH_COMPRESSION].decodePrimitive(o,t).then(function(c){return vg(c,o,t)})}let a=[];for(let o=0,c=e.length;o<c;o++){let l=e[o],h=hM(l),u=s[h];if(u)a.push(u.promise);else{let f;l.extensions&&l.extensions[Lt.KHR_DRACO_MESH_COMPRESSION]?f=r(l):f=vg(new Jt,l,t),l.mode===ts.TRIANGLE_STRIP?f=f.then(d=>Nd(d,el)):l.mode===ts.TRIANGLE_FAN&&(f=f.then(d=>Nd(d,Ko))),s[h]={primitive:l,promise:f},a.push(f)}}return Promise.all(a)}loadMesh(e){let t=this,n=this.json,s=this.extensions,r=n.meshes[e],a=r.primitives,o=[];for(let c=0,l=a.length;c<l;c++){let h=a[c].material===void 0?oM(this.cache):this.getDependency("material",a[c].material);o.push(h)}return o.push(t.loadGeometries(a)),Promise.all(o).then(async function(c){let l=c.slice(0,c.length-1),h=c[c.length-1],u=[];for(let d=0,m=h.length;d<m;d++){let x=h[d],g=a[d],p,b=l[d];if(g.mode===ts.TRIANGLES||g.mode===ts.TRIANGLE_STRIP||g.mode===ts.TRIANGLE_FAN||g.mode===void 0){let y=r.isSkinnedMesh===!0,_=x.hasAttribute("skinIndex")&&x.hasAttribute("skinWeight");y&&_===!1&&console.warn("THREE.GLTFLoader: Missing skinIndex or skinWeight attributes. Skinning disabled."),p=y&&_?new Lc(x,b):new kt(x,b),p.isSkinnedMesh===!0&&p.normalizeSkinWeights()}else if(g.mode===ts.LINES)p=new Nc(x,b);else if(g.mode===ts.LINE_STRIP)p=new ya(x,b);else if(g.mode===ts.LINE_LOOP)p=new Uc(x,b);else if(g.mode===ts.POINTS)p=new Ma(x,b);else throw new Error("THREE.GLTFLoader: Primitive mode unsupported: "+g.mode);Object.keys(p.geometry.morphAttributes).length>0&&lM(p,r),p.name=t.createUniqueName(r.name||"mesh_"+e),Ns(p,r),g.extensions&&Da(s,p,g),t.assignFinalMaterial(p),u.push(p)}for(let d=0,m=u.length;d<m;d++)t.associations.set(u[d],{meshes:e,primitives:d});if(u.length===1)return r.extensions&&Da(s,u[0],r),u[0];let f=new un;r.extensions&&Da(s,f,r),t.associations.set(f,{meshes:e});for(let d=0,m=u.length;d<m;d++)f.add(u[d]);return f})}loadCamera(e){let t,n=this.json.cameras[e],s=n[n.type];if(!s){console.warn("THREE.GLTFLoader: Missing camera parameters.");return}return n.type==="perspective"?t=new Pn(wu.radToDeg(s.yfov),s.aspectRatio||1,s.znear||1,s.zfar||2e6):n.type==="orthographic"&&(t=new wi(-s.xmag,s.xmag,s.ymag,-s.ymag,s.znear,s.zfar)),n.name&&(t.name=this.createUniqueName(n.name)),Ns(t,n),Promise.resolve(t)}loadSkin(e){let t=this.json.skins[e],n=[];for(let s=0,r=t.joints.length;s<r;s++)n.push(this._loadNodeShallow(t.joints[s]));return t.inverseBindMatrices!==void 0?n.push(this.getDependency("accessor",t.inverseBindMatrices)):n.push(null),Promise.all(n).then(function(s){let r=s.pop(),a=s,o=[],c=[];for(let l=0,h=a.length;l<h;l++){let u=a[l];if(u){o.push(u);let f=new $e;r!==null&&f.fromArray(r.array,l*16),c.push(f)}else console.warn('THREE.GLTFLoader: Joint "%s" could not be found.',t.joints[l])}return new Fc(o,c)})}loadAnimation(e){let t=this.json,n=this,s=t.animations[e],r=s.name?s.name:"animation_"+e,a=[],o=[],c=[],l=[],h=[];for(let u=0,f=s.channels.length;u<f;u++){let d=s.channels[u],m=s.samplers[d.sampler],x=d.target,g=x.node,p=s.parameters!==void 0?s.parameters[m.input]:m.input,b=s.parameters!==void 0?s.parameters[m.output]:m.output;x.node!==void 0&&(a.push(this.getDependency("node",g)),o.push(this.getDependency("accessor",p)),c.push(this.getDependency("accessor",b)),l.push(m),h.push(x))}return Promise.all([Promise.all(a),Promise.all(o),Promise.all(c),Promise.all(l),Promise.all(h)]).then(function(u){let f=u[0],d=u[1],m=u[2],x=u[3],g=u[4],p=[];for(let y=0,_=f.length;y<_;y++){let S=f[y],T=d[y],v=m[y],w=x[y],F=g[y];if(S===void 0)continue;S.updateMatrix&&S.updateMatrix();let P=n._createAnimationTracks(S,T,v,w,F);if(P)for(let O=0;O<P.length;O++)p.push(P[O])}let b=new Gc(r,void 0,p);return Ns(b,s),b})}createNodeMesh(e){let t=this.json,n=this,s=t.nodes[e];return s.mesh===void 0?null:n.getDependency("mesh",s.mesh).then(function(r){let a=n._getNodeRef(n.meshCache,s.mesh,r);return s.weights!==void 0&&a.traverse(function(o){if(o.isMesh)for(let c=0,l=s.weights.length;c<l;c++)o.morphTargetInfluences[c]=s.weights[c]}),a})}loadNode(e){let t=this.json,n=this,s=t.nodes[e],r=n._loadNodeShallow(e),a=[],o=s.children||[];for(let l=0,h=o.length;l<h;l++)a.push(n.getDependency("node",o[l]));let c=s.skin===void 0?Promise.resolve(null):n.getDependency("skin",s.skin);return Promise.all([r,Promise.all(a),c]).then(function(l){let h=l[0],u=l[1],f=l[2];f!==null&&h.traverse(function(d){d.isSkinnedMesh&&d.bind(f,fM)});for(let d=0,m=u.length;d<m;d++)h.add(u[d]);if(h.userData.pivot!==void 0&&u.length>0){let d=h.userData.pivot,m=u[0];h.pivot=new U().fromArray(d),h.position.x-=d[0],h.position.y-=d[1],h.position.z-=d[2],m.position.set(0,0,0),delete h.userData.pivot}return h})}_loadNodeShallow(e){let t=this.json,n=this.extensions,s=this;if(this.nodeCache[e]!==void 0)return this.nodeCache[e];let r=t.nodes[e],a=r.name?s.createUniqueName(r.name):"",o=[],c=s._invokeOne(function(l){return l.createNodeMesh&&l.createNodeMesh(e)});return c&&o.push(c),r.camera!==void 0&&o.push(s.getDependency("camera",r.camera).then(function(l){return s._getNodeRef(s.cameraCache,r.camera,l)})),s._invokeAll(function(l){return l.createNodeAttachment&&l.createNodeAttachment(e)}).forEach(function(l){o.push(l)}),this.nodeCache[e]=Promise.all(o).then(function(l){let h;if(r.isBone===!0?h=new Fo:l.length>1?h=new un:l.length===1?h=l[0]:h=new gn,h!==l[0])for(let u=0,f=l.length;u<f;u++)h.add(l[u]);if(r.name&&(h.userData.name=r.name,h.name=a),Ns(h,r),r.extensions&&Da(n,h,r),r.matrix!==void 0){let u=new $e;u.fromArray(r.matrix),h.applyMatrix4(u)}else r.translation!==void 0&&h.position.fromArray(r.translation),r.rotation!==void 0&&h.quaternion.fromArray(r.rotation),r.scale!==void 0&&h.scale.fromArray(r.scale);if(!s.associations.has(h))s.associations.set(h,{});else if(r.mesh!==void 0&&s.meshCache.refs[r.mesh]>1){let u=s.associations.get(h);s.associations.set(h,{...u})}return s.associations.get(h).nodes=e,h}),this.nodeCache[e]}loadScene(e){let t=this.extensions,n=this.json.scenes[e],s=this,r=new un;n.name&&(r.name=s.createUniqueName(n.name)),Ns(r,n),n.extensions&&Da(t,r,n);let a=n.nodes||[],o=[];for(let c=0,l=a.length;c<l;c++)o.push(s.getDependency("node",a[c]));return Promise.all(o).then(function(c){for(let h=0,u=c.length;h<u;h++){let f=c[h];f.parent!==null?r.add(pg(f)):r.add(f)}let l=h=>{let u=new Map;for(let[f,d]of s.associations)(f instanceof Si||f instanceof Xn)&&u.set(f,d);return h.traverse(f=>{let d=s.associations.get(f);d!=null&&u.set(f,d)}),u};return s.associations=l(r),r})}_createAnimationTracks(e,t,n,s,r){let a=[],o=e.name?e.name:e.uuid,c=[];function l(d){d.morphTargetInfluences&&c.push(d.name?d.name:d.uuid)}Wr[r.path]===Wr.weights?(l(e),e.isGroup&&e.children.forEach(l)):c.push(o);let h;switch(Wr[r.path]){case Wr.weights:h=lr;break;case Wr.rotation:h=hr;break;case Wr.translation:case Wr.scale:h=zr;break;default:n.itemSize===1?h=lr:h=zr;break}let u=s.interpolation!==void 0?aM[s.interpolation]:ga,f=this._getArrayFromAccessor(n);for(let d=0,m=c.length;d<m;d++){let x=new h(c[d]+"."+Wr[r.path],t.array,f,u);s.interpolation==="CUBICSPLINE"&&this._createCubicSplineTrackInterpolant(x),a.push(x)}return a}_getArrayFromAccessor(e){let t=e.array;if(e.normalized){let n=l0(t.constructor),s=new Float32Array(t.length);for(let r=0,a=t.length;r<a;r++)s[r]=t[r]*n;t=s}return t}_createCubicSplineTrackInterpolant(e){e.createInterpolant=function(n){let s=this instanceof hr?o0:Du;return new s(this.times,this.values,this.getValueSize()/3,n)},e.createInterpolant.isInterpolantFactoryMethodGLTFCubicSpline=!0}};function dM(i,e,t){let n=e.attributes,s=new Mi;if(n.POSITION!==void 0){let o=t.json.accessors[n.POSITION],c=o.min,l=o.max;if(c!==void 0&&l!==void 0){if(s.set(new U(c[0],c[1],c[2]),new U(l[0],l[1],l[2])),o.normalized){let h=l0(Qo[o.componentType]);s.min.multiplyScalar(h),s.max.multiplyScalar(h)}}else{console.warn("THREE.GLTFLoader: Missing min/max properties for accessor POSITION.");return}}else return;let r=e.targets;if(r!==void 0){let o=new U,c=new U;for(let l=0,h=r.length;l<h;l++){let u=r[l];if(u.POSITION!==void 0){let f=t.json.accessors[u.POSITION],d=f.min,m=f.max;if(d!==void 0&&m!==void 0){if(c.setX(Math.max(Math.abs(d[0]),Math.abs(m[0]))),c.setY(Math.max(Math.abs(d[1]),Math.abs(m[1]))),c.setZ(Math.max(Math.abs(d[2]),Math.abs(m[2]))),f.normalized){let x=l0(Qo[f.componentType]);c.multiplyScalar(x)}o.max(c)}else console.warn("THREE.GLTFLoader: Missing min/max properties for accessor POSITION.")}}s.expandByVector(o)}i.boundingBox=s;let a=new In;s.getCenter(a.center),a.radius=s.min.distanceTo(s.max)/2,i.boundingSphere=a}function vg(i,e,t){let n=e.attributes,s=[];function r(a,o){return t.getDependency("accessor",a).then(function(c){i.setAttribute(o,c)})}for(let a in n){let o=c0[a]||a.toLowerCase();o in i.attributes||s.push(r(n[a],o))}if(e.indices!==void 0&&!i.index){let a=t.getDependency("accessor",e.indices).then(function(o){i.setIndex(o)});s.push(a)}return It.workingColorSpace!==Qn&&"COLOR_0"in n&&console.warn(`THREE.GLTFLoader: Converting vertex colors from "srgb-linear" to "${It.workingColorSpace}" not supported.`),Ns(i,e),dM(i,e,t),Promise.all(s).then(function(){return e.targets!==void 0?cM(i,e.targets,t):i})}var yg=(function(){var i="b9H79Tebbbe8Fv9Gbb9Gvuuuuueu9Giuuub9Geueu9Giuuueuixkbeeeddddillviebeoweuecj:Gdkr;Neqo9TW9T9VV95dbH9F9F939H79T9F9J9H229F9Jt9VV7bb8A9TW79O9V9Wt9F9KW9J9V9KW9wWVtW949c919M9MWVbeY9TW79O9V9Wt9F9KW9J9V9KW69U9KW949c919M9MWVbdE9TW79O9V9Wt9F9KW9J9V9KW69U9KW949tWG91W9U9JWbiL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9p9JtblK9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9r919HtbvL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWVT949WboY9TW79O9V9Wt9F9KW9J9V9KWS9P2tWVJ9V29VVbrl79IV9Rbwq:VZkdbk:XYi5ud9:du8Jjjjjbcj;kb9Rgv8Kjjjjbc9:hodnalTmbcuhoaiRbbgrc;WeGc:Ge9hmbarcsGgwce0mbc9:hoalcufadcd4cbawEgDadfgrcKcaawEgqaraq0Egk6mbaicefhxcj;abad9Uc;WFbGcjdadca0EhmaialfgPar9Rgoadfhsavaoadz:jjjjbgzceVhHcbhOdndninaeaO9nmeaPax9RaD6mdamaeaO9RaOamfgoae6EgAcsfglc9WGhCabaOad2fhXaAcethQaxaDfhiaOaeaoaeao6E9RhLalcl4cifcd4hKazcj;cbfaAfhYcbh8AazcjdfhEaHh3incbh5dnawTmbaxa8Acd4fRbbh5kcbh8Eazcj;cbfhqinaih8Fdndndndna5a8Ecet4ciGgoc9:fPdebdkaPa8F9RaA6mrazcj;cbfa8EaA2fa8FaAz:jjjjb8Aa8FaAfhixdkazcj;cbfa8EaA2fcbaAz:kjjjb8Aa8FhixekaPa8F9RaK6mva8FaKfhidnaCTmbaPai9RcK6mbaocdtc:q:G:cjbfcj:G:cjbawEhaczhrcbhlinargoc9Wfghaqfhrdndndndndndnaaa8Fahco4fRbbalcoG4ciGcdtfydbPDbedvivvvlvkar9cb83bwar9cb83bbxlkarcbaiRbdai8Xbb9c:c:qj:bw9:9c:q;c1:I1e:d9c:b:c:e1z9:gg9cjjjjjz:dg8J9qE86bbaqaofgrcGfcbaicdfa8J9c8N1:NfghRbbag9cjjjjjw:dg8J9qE86bbarcVfcbaha8J9c8M1:NfghRbbag9cjjjjjl:dg8J9qE86bbarc7fcbaha8J9c8L1:NfghRbbag9cjjjjjd:dg8J9qE86bbarctfcbaha8J9c8K1:NfghRbbag9cjjjjje:dg8J9qE86bbarc91fcbaha8J9c8J1:NfghRbbag9cjjjj;ab:dg8J9qE86bbarc4fcbaha8J9cg1:NfghRbbag9cjjjja:dg8J9qE86bbarc93fcbaha8J9ch1:NfghRbbag9cjjjjz:dgg9qE86bbarc94fcbahag9ca1:NfghRbbai8Xbe9c:c:qj:bw9:9c:q;c1:I1e:d9c:b:c:e1z9:gg9cjjjjjz:dg8J9qE86bbarc95fcbaha8J9c8N1:NfgiRbbag9cjjjjjw:dg8J9qE86bbarc96fcbaia8J9c8M1:NfgiRbbag9cjjjjjl:dg8J9qE86bbarc97fcbaia8J9c8L1:NfgiRbbag9cjjjjjd:dg8J9qE86bbarc98fcbaia8J9c8K1:NfgiRbbag9cjjjjje:dg8J9qE86bbarc99fcbaia8J9c8J1:NfgiRbbag9cjjjj;ab:dg8J9qE86bbarc9:fcbaia8J9cg1:NfgiRbbag9cjjjja:dg8J9qE86bbarcufcbaia8J9ch1:NfgiRbbag9cjjjjz:dgg9qE86bbaiag9ca1:NfhixikaraiRblaiRbbghco4g8Ka8KciSg8KE86bbaqaofgrcGfaiclfa8Kfg8KRbbahcl4ciGg8La8LciSg8LE86bbarcVfa8Ka8Lfg8KRbbahcd4ciGg8La8LciSg8LE86bbarc7fa8Ka8Lfg8KRbbahciGghahciSghE86bbarctfa8Kahfg8KRbbaiRbeghco4g8La8LciSg8LE86bbarc91fa8Ka8Lfg8KRbbahcl4ciGg8La8LciSg8LE86bbarc4fa8Ka8Lfg8KRbbahcd4ciGg8La8LciSg8LE86bbarc93fa8Ka8Lfg8KRbbahciGghahciSghE86bbarc94fa8Kahfg8KRbbaiRbdghco4g8La8LciSg8LE86bbarc95fa8Ka8Lfg8KRbbahcl4ciGg8La8LciSg8LE86bbarc96fa8Ka8Lfg8KRbbahcd4ciGg8La8LciSg8LE86bbarc97fa8Ka8Lfg8KRbbahciGghahciSghE86bbarc98fa8KahfghRbbaiRbigico4g8Ka8KciSg8KE86bbarc99faha8KfghRbbaicl4ciGg8Ka8KciSg8KE86bbarc9:faha8KfghRbbaicd4ciGg8Ka8KciSg8KE86bbarcufaha8KfgrRbbaiciGgiaiciSgiE86bbaraifhixdkaraiRbwaiRbbghcl4g8Ka8KcsSg8KE86bbaqaofgrcGfaicwfa8Kfg8KRbbahcsGghahcsSghE86bbarcVfa8KahfghRbbaiRbeg8Kcl4g8La8LcsSg8LE86bbarc7faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarctfaha8KfghRbbaiRbdg8Kcl4g8La8LcsSg8LE86bbarc91faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc4faha8KfghRbbaiRbig8Kcl4g8La8LcsSg8LE86bbarc93faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc94faha8KfghRbbaiRblg8Kcl4g8La8LcsSg8LE86bbarc95faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc96faha8KfghRbbaiRbvg8Kcl4g8La8LcsSg8LE86bbarc97faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc98faha8KfghRbbaiRbog8Kcl4g8La8LcsSg8LE86bbarc99faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc9:faha8KfghRbbaiRbrgicl4g8Ka8KcsSg8KE86bbarcufaha8KfgrRbbaicsGgiaicsSgiE86bbaraifhixekarai8Pbw83bwarai8Pbb83bbaiczfhikdnaoaC9pmbalcdfhlaoczfhraPai9RcL0mekkaoaC6moaimexokaCmva8FTmvkaqaAfhqa8Ecefg8Ecl9hmbkdndndndnawTmbasa8Acd4fRbbgociGPlbedrbkaATmdaza8Afh8Fazcj;cbfhhcbh8EaEhaina8FRbbhraahocbhlinaoahalfRbbgqce4cbaqceG9R7arfgr86bbaoadfhoaAalcefgl9hmbkaacefhaa8Fcefh8FahaAfhha8Ecefg8Ecl9hmbxikkaATmeaza8Afhaazcj;cbfhhcbhoceh8EaYh8FinaEaofhlaa8Vbbhrcbhoinala8FaofRbbcwtahaofRbbgqVc;:FiGce4cbaqceG9R7arfgr87bbaladfhlaLaocefgofmbka8FaQfh8FcdhoaacdfhaahaQfhha8EceGhlcbh8EalmbxdkkaATmbaocl4h8Eaza8AfRbbhqcwhoa3hlinalRbbaotaqVhqalcefhlaocwfgoca9hmbkcbhhaEh8FaYhainazcj;cbfahfRbbhrcwhoaahlinalRbbaotarVhralaAfhlaocwfgoca9hmbkara8E94aq7hqcbhoa8Fhlinalaqao486bbalcefhlaocwfgoca9hmbka8Fadfh8FaacefhaahcefghaA9hmbkkaEclfhEa3clfh3a8Aclfg8Aad6mbkaXazcjdfaAad2z:jjjjb8AazazcjdfaAcufad2fadz:jjjjb8AaAaOfhOaihxaimbkc9:hoxdkcbc99aPax9RakSEhoxekc9:hokavcj;kbf8Kjjjjbaok:ysezu8Jjjjjbc;ae9Rgv8Kjjjjbc9:hodnalaeci9UgrcHf6mbcuhoaiRbbgwc;WeGc;Ge9hmbawcsGgDce0mbavc;abfcFecjez:kjjjb8Aav9cu83iUav9cu83i8Wav9cu83iyav9cu83iaav9cu83iKav9cu83izav9cu83iwav9cu83ibaialfc9WfhqaicefgwarfhldnaeTmbcmcsaDceSEhkcbhxcbhmcbhrcbhicbhoindnalaq9nmbc9:hoxikdndnawRbbgDc;Ve0mbavc;abfaoaDcu7gPcl4fcsGcitfgsydlhzasydbhHdndnaDcsGgsak9pmbavaiaPfcsGcdtfydbaxasEhDaxasTgOfhxxekdndnascsSmbcehOasc987asamffcefhDxekalcefhDal8SbbgscFeGhPdndnascu9mmbaDhlxekalcvfhlaPcFbGhPcrhsdninaD8SbbgOcFbGastaPVhPaOcu9kmeaDcefhDascrfgsc8J9hmbxdkkaDcefhlkcehOaPce4cbaPceG9R7amfhDkaDhmkavc;abfaocitfgsaDBdbasazBdlavaicdtfaDBdbavc;abfaocefcsGcitfgsaHBdbasaDBdlaocdfhoaOaifhidnadcd9hmbabarcetfgsaH87ebasclfaD87ebascdfaz87ebxdkabarcdtfgsaHBdbascwfaDBdbasclfazBdbxekdnaDcpe0mbavaiaqaDcsGfRbbgscl4gP9RcsGcdtfydbaxcefgOaPEhDavaias9RcsGcdtfydbaOaPTgzfgOascsGgPEhsaPThPdndnadcd9hmbabarcetfgHax87ebaHclfas87ebaHcdfaD87ebxekabarcdtfgHaxBdbaHcwfasBdbaHclfaDBdbkavaicdtfaxBdbavc;abfaocitfgHaDBdbaHaxBdlavaicefgicsGcdtfaDBdbavc;abfaocefcsGcitfgHasBdbaHaDBdlavaiazfgicsGcdtfasBdbavc;abfaocdfcsGcitfgDaxBdbaDasBdlaocifhoaiaPfhiaOaPfhxxekaxcbalRbbgsEgHaDc;:eSgDfhOascsGhAdndnascl4gCmbaOcefhzxekaOhzavaiaC9RcsGcdtfydbhOkdndnaAmbazcefhxxekazhxavaias9RcsGcdtfydbhzkdndnaDTmbalcefhDxekalcdfhDal8SbegPcFeGhsdnaPcu9kmbalcofhHascFbGhscrhldninaD8SbbgPcFbGaltasVhsaPcu9kmeaDcefhDalcrfglc8J9hmbkaHhDxekaDcefhDkasce4cbasceG9R7amfgmhHkdndnaCcsSmbaDhsxekaDcefhsaD8SbbglcFeGhPdnalcu9kmbaDcvfhOaPcFbGhPcrhldninas8SbbgDcFbGaltaPVhPaDcu9kmeascefhsalcrfglc8J9hmbkaOhsxekascefhskaPce4cbaPceG9R7amfgmhOkdndnaAcsSmbashlxekascefhlas8SbbgDcFeGhPdnaDcu9kmbascvfhzaPcFbGhPcrhDdninal8SbbgscFbGaDtaPVhPascu9kmealcefhlaDcrfgDc8J9hmbkazhlxekalcefhlkaPce4cbaPceG9R7amfgmhzkdndnadcd9hmbabarcetfgDaH87ebaDclfaz87ebaDcdfaO87ebxekabarcdtfgDaHBdbaDcwfazBdbaDclfaOBdbkavc;abfaocitfgDaOBdbaDaHBdlavaicdtfaHBdbavc;abfaocefcsGcitfgDazBdbaDaOBdlavaicefgicsGcdtfaOBdbavc;abfaocdfcsGcitfgDaHBdbaDazBdlavaiaCTaCcsSVfgicsGcdtfazBdbaiaATaAcsSVfhiaocifhokawcefhwaocsGhoaicsGhiarcifgrae6mbkkcbc99alaqSEhokavc;aef8Kjjjjbaok:clevu8Jjjjjbcz9Rhvdnalaecvf9pmbc9:skdnaiRbbc;:eGc;qeSmbcuskav9cb83iwaicefhoaialfc98fhrdnaeTmbdnadcdSmbcbhwindnaoar6mbc9:skaocefhlao8SbbgicFeGhddndnaicu9mmbalhoxekaocvfhoadcFbGhdcrhidninal8SbbgDcFbGaitadVhdaDcu9kmealcefhlaicrfgic8J9hmbxdkkalcefhokabawcdtfadc8Etc8F91adcd47avcwfadceGcdtVglydbfgiBdbalaiBdbawcefgwae9hmbxdkkcbhwindnaoar6mbc9:skaocefhlao8SbbgicFeGhddndnaicu9mmbalhoxekaocvfhoadcFbGhdcrhidninal8SbbgDcFbGaitadVhdaDcu9kmealcefhlaicrfgic8J9hmbxdkkalcefhokabawcetfadc8Etc8F91adcd47avcwfadceGcdtVglydbfgi87ebalaiBdbawcefgwae9hmbkkcbc99aoarSEk:Lvoeue99dud99eud99dndnadcl9hmbaeTmeindndnabcdfgd8Sbb:Yab8Sbbgi:Ygl:l:tabcefgv8Sbbgo:Ygr:l:tgwJbb;:9cawawNJbbbbawawJbbbb9GgDEgq:mgkaqaicb9iEalMgwawNakaqaocb9iEarMgqaqNMM:r:vglNJbbbZJbbb:;aDEMgr:lJbbb9p9DTmbar:Ohixekcjjjj94hikadai86bbdndnaqalNJbbbZJbbb:;aqJbbbb9GEMgq:lJbbb9p9DTmbaq:Ohdxekcjjjj94hdkavad86bbdndnawalNJbbbZJbbb:;awJbbbb9GEMgw:lJbbb9p9DTmbaw:Ohdxekcjjjj94hdkabad86bbabclfhbaecufgembxdkkaeTmbindndnabclfgd8Ueb:Yab8Uebgi:Ygl:l:tabcdfgv8Uebgo:Ygr:l:tgwJb;:FSawawNJbbbbawawJbbbb9GgDEgq:mgkaqaicb9iEalMgwawNakaqaocb9iEarMgqaqNMM:r:vglNJbbbZJbbb:;aDEMgr:lJbbb9p9DTmbar:Ohixekcjjjj94hikadai87ebdndnaqalNJbbbZJbbb:;aqJbbbb9GEMgq:lJbbb9p9DTmbaq:Ohdxekcjjjj94hdkavad87ebdndnawalNJbbbZJbbb:;awJbbbb9GEMgw:lJbbb9p9DTmbaw:Ohdxekcjjjj94hdkabad87ebabcwfhbaecufgembkkk:4ioiue99dud99dud99dnaeTmbcbhiabhlindndnal8Uebgv:YgoJ:ji:1Salcof8UebgrciVgw:Y:vgDNJbbbZJbbb:;avcu9kEMgq:lJbbb9p9DTmbaq:Ohkxekcjjjj94hkkalclf8Uebhvalcdf8UebhxalarcefciGcetfak87ebdndnax:YgqaDNJbbbZJbbb:;axcu9kEMgm:lJbbb9p9DTmbam:Ohxxekcjjjj94hxkabaiarciGgkfcd7cetfax87ebdndnav:YgmaDNJbbbZJbbb:;avcu9kEMgP:lJbbb9p9DTmbaP:Ohvxekcjjjj94hvkalarcufciGcetfav87ebdndnawaw2:ZgPaPMaoaoN:taqaqN:tamamN:tgoJbbbbaoJbbbb9GE:raDNJbbbZMgD:lJbbb9p9DTmbaD:Ohrxekcjjjj94hrkalakcetfar87ebalcwfhlaiclfhiaecufgembkkk9mbdnadcd4ae2gdTmbinababydbgecwtcw91:Yaece91cjjj98Gcjjj;8if::NUdbabclfhbadcufgdmbkkk:Tvirud99eudndnadcl9hmbaeTmeindndnabRbbgiabcefgl8Sbbgvabcdfgo8Sbbgrf9R:YJbbuJabcifgwRbbgdce4adVgDcd4aDVgDcl4aDVgD:Z:vgqNJbbbZMgk:lJbbb9p9DTmbak:Ohxxekcjjjj94hxkaoax86bbdndnaraif:YaqNJbbbZMgk:lJbbb9p9DTmbak:Ohoxekcjjjj94hokalao86bbdndnavaifar9R:YaqNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikabai86bbdndnaDadcetGadceGV:ZaqNJbbbZMgq:lJbbb9p9DTmbaq:Ohdxekcjjjj94hdkawad86bbabclfhbaecufgembxdkkaeTmbindndnab8Vebgiabcdfgl8Uebgvabclfgo8Uebgrf9R:YJbFu9habcofgw8Vebgdce4adVgDcd4aDVgDcl4aDVgDcw4aDVgD:Z:vgqNJbbbZMgk:lJbbb9p9DTmbak:Ohxxekcjjjj94hxkaoax87ebdndnaraif:YaqNJbbbZMgk:lJbbb9p9DTmbak:Ohoxekcjjjj94hokalao87ebdndnavaifar9R:YaqNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikabai87ebdndnaDadcetGadceGV:ZaqNJbbbZMgq:lJbbb9p9DTmbaq:Ohdxekcjjjj94hdkawad87ebabcwfhbaecufgembkkk9teiucbcbyd:K:G:cjbgeabcifc98GfgbBd:K:G:cjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik;LeeeudndnaeabVciGTmbabhixekdndnadcz9pmbabhixekabhiinaiaeydbBdbaiclfaeclfydbBdbaicwfaecwfydbBdbaicxfaecxfydbBdbaeczfheaiczfhiadc9Wfgdcs0mbkkadcl6mbinaiaeydbBdbaeclfheaiclfhiadc98fgdci0mbkkdnadTmbinaiaeRbb86bbaicefhiaecefheadcufgdmbkkabk;aeedudndnabciGTmbabhixekaecFeGc:b:c:ew2hldndnadcz9pmbabhixekabhiinaialBdbaicxfalBdbaicwfalBdbaiclfalBdbaiczfhiadc9Wfgdcs0mbkkadcl6mbinaialBdbaiclfhiadc98fgdci0mbkkdnadTmbinaiae86bbaicefhiadcufgdmbkkabkk83dbcj:Gdk8Kbbbbdbbblbbbwbbbbbbbebbbdbbblbbbwbbbbc:K:Gdkl8W:qbb",e="b9H79TebbbeKl9Gbb9Gvuuuuueu9Giuuub9Geueuixkbbebeeddddilve9Weeeviebeoweuecj:Gdkr;Neqo9TW9T9VV95dbH9F9F939H79T9F9J9H229F9Jt9VV7bb8A9TW79O9V9Wt9F9KW9J9V9KW9wWVtW949c919M9MWVbdY9TW79O9V9Wt9F9KW9J9V9KW69U9KW949c919M9MWVblE9TW79O9V9Wt9F9KW9J9V9KW69U9KW949tWG91W9U9JWbvL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9p9JtboK9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9r919HtbrL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWVT949WbwY9TW79O9V9Wt9F9KW9J9V9KWS9P2tWVJ9V29VVbDl79IV9Rbqq:W9Dklbzik94evu8Jjjjjbcz9Rhbcbheincbhdcbhiinabcwfadfaicjuaead4ceGglE86bbaialfhiadcefgdcw9hmbkaeai86b:q:W:cjbaecitab8Piw83i:q:G:cjbaecefgecjd9hmbkk:JBl8Aud97dur978Jjjjjbcj;kb9Rgv8Kjjjjbc9:hodnalTmbcuhoaiRbbgrc;WeGc:Ge9hmbarcsGgwce0mbc9:hoalcufadcd4cbawEgDadfgrcKcaawEgqaraq0Egk6mbaialfgxar9RhodnadTgmmbavaoad;8qbbkaicefhPcj;abad9Uc;WFbGcjdadca0EhsdndndnadTmbaoadfhzcbhHinaeaH9nmdaxaP9RaD6miabaHad2fhOaPaDfhAasaeaH9RaHasfae6EgCcsfgocl4cifcd4hXavcj;cbfaoc9WGgQcetfhLavcj;cbfaQci2fhKavcj;cbfaQfhYcbh8Aaoc;ab6hEincbh3dnawTmbaPa8Acd4fRbbh3kcbh5avcj;cbfh8Eindndndndna3a5cet4ciGgoc9:fPdebdkaxaA9RaQ6mwdnaQTmbavcj;cbfa5aQ2faAaQ;8qbbkaAaCfhAxdkaQTmeavcj;cbfa5aQ2fcbaQ;8kbxekaxaA9RaX6moaoclVcbawEhraAaXfhocbhidnaEmbaxao9Rc;Gb6mbcbhlina8EalfhidndndndndndnaAalco4fRbbgqciGarfPDbedibledibkaipxbbbbbbbbbbbbbbbbpklbxlkaiaopbblaopbbbg8Fclp:mea8FpmbzeHdOiAlCvXoQrLg8Fcdp:mea8FpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9ogapxiiiiiiiiiiiiiiiip8Jg8Fp5b9cjF;8;4;W;G;ab9:9cU1:Nghcitpbi:q:G:cjbahRb:q:W:cjbghpsa8Fp5e9cjF;8;4;W;G;ab9:9cU1:Nggcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPaaa8Fp9spklbahaoclffagRb:q:W:cjbfhoxikaiaopbbwaopbbbg8Fclp:mea8FpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9ogapxssssssssssssssssp8Jg8Fp5b9cjF;8;4;W;G;ab9:9cU1:Nghcitpbi:q:G:cjbahRb:q:W:cjbghpsa8Fp5e9cjF;8;4;W;G;ab9:9cU1:Nggcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPaaa8Fp9spklbahaocwffagRb:q:W:cjbfhoxdkaiaopbbbpklbaoczfhoxekaiaopbbdaoRbbghcitpbi:q:G:cjbahRb:q:W:cjbghpsaoRbeggcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPpklbahaocdffagRb:q:W:cjbfhokdndndndndndnaqcd4ciGarfPDbedibledibkaiczfpxbbbbbbbbbbbbbbbbpklbxlkaiczfaopbblaopbbbg8Fclp:mea8FpmbzeHdOiAlCvXoQrLg8Fcdp:mea8FpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9ogapxiiiiiiiiiiiiiiiip8Jg8Fp5b9cjF;8;4;W;G;ab9:9cU1:Nghcitpbi:q:G:cjbahRb:q:W:cjbghpsa8Fp5e9cjF;8;4;W;G;ab9:9cU1:Nggcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPaaa8Fp9spklbahaoclffagRb:q:W:cjbfhoxikaiczfaopbbwaopbbbg8Fclp:mea8FpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9ogapxssssssssssssssssp8Jg8Fp5b9cjF;8;4;W;G;ab9:9cU1:Nghcitpbi:q:G:cjbahRb:q:W:cjbghpsa8Fp5e9cjF;8;4;W;G;ab9:9cU1:Nggcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPaaa8Fp9spklbahaocwffagRb:q:W:cjbfhoxdkaiczfaopbbbpklbaoczfhoxekaiczfaopbbdaoRbbghcitpbi:q:G:cjbahRb:q:W:cjbghpsaoRbeggcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPpklbahaocdffagRb:q:W:cjbfhokdndndndndndnaqcl4ciGarfPDbedibledibkaicafpxbbbbbbbbbbbbbbbbpklbxlkaicafaopbblaopbbbg8Fclp:mea8FpmbzeHdOiAlCvXoQrLg8Fcdp:mea8FpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9ogapxiiiiiiiiiiiiiiiip8Jg8Fp5b9cjF;8;4;W;G;ab9:9cU1:Nghcitpbi:q:G:cjbahRb:q:W:cjbghpsa8Fp5e9cjF;8;4;W;G;ab9:9cU1:Nggcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPaaa8Fp9spklbahaoclffagRb:q:W:cjbfhoxikaicafaopbbwaopbbbg8Fclp:mea8FpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9ogapxssssssssssssssssp8Jg8Fp5b9cjF;8;4;W;G;ab9:9cU1:Nghcitpbi:q:G:cjbahRb:q:W:cjbghpsa8Fp5e9cjF;8;4;W;G;ab9:9cU1:Nggcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPaaa8Fp9spklbahaocwffagRb:q:W:cjbfhoxdkaicafaopbbbpklbaoczfhoxekaicafaopbbdaoRbbghcitpbi:q:G:cjbahRb:q:W:cjbghpsaoRbeggcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPpklbahaocdffagRb:q:W:cjbfhokdndndndndndnaqco4arfPDbedibledibkaic8Wfpxbbbbbbbbbbbbbbbbpklbxlkaic8Wfaopbblaopbbbg8Fclp:mea8FpmbzeHdOiAlCvXoQrLg8Fcdp:mea8FpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9ogapxiiiiiiiiiiiiiiiip8Jg8Fp5b9cjF;8;4;W;G;ab9:9cU1:Ngicitpbi:q:G:cjbaiRb:q:W:cjbgipsa8Fp5e9cjF;8;4;W;G;ab9:9cU1:Ngqcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPaaa8Fp9spklbaiaoclffaqRb:q:W:cjbfhoxikaic8Wfaopbbwaopbbbg8Fclp:mea8FpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9ogapxssssssssssssssssp8Jg8Fp5b9cjF;8;4;W;G;ab9:9cU1:Ngicitpbi:q:G:cjbaiRb:q:W:cjbgipsa8Fp5e9cjF;8;4;W;G;ab9:9cU1:Ngqcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPaaa8Fp9spklbaiaocwffaqRb:q:W:cjbfhoxdkaic8Wfaopbbbpklbaoczfhoxekaic8WfaopbbdaoRbbgicitpbi:q:G:cjbaiRb:q:W:cjbgipsaoRbegqcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPpklbaiaocdffaqRb:q:W:cjbfhokalc;abfhialcjefaQ0meaihlaxao9Rc;Fb0mbkkdnaiaQ9pmbaici4hlinaxao9RcK6mwa8EaifhqdndndndndndnaAaico4fRbbalcoG4ciGarfPDbedibledibkaqpxbbbbbbbbbbbbbbbbpkbbxlkaqaopbblaopbbbg8Fclp:mea8FpmbzeHdOiAlCvXoQrLg8Fcdp:mea8FpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9ogapxiiiiiiiiiiiiiiiip8Jg8Fp5b9cjF;8;4;W;G;ab9:9cU1:Nghcitpbi:q:G:cjbahRb:q:W:cjbghpsa8Fp5e9cjF;8;4;W;G;ab9:9cU1:Nggcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPaaa8Fp9spkbbahaoclffagRb:q:W:cjbfhoxikaqaopbbwaopbbbg8Fclp:mea8FpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9ogapxssssssssssssssssp8Jg8Fp5b9cjF;8;4;W;G;ab9:9cU1:Nghcitpbi:q:G:cjbahRb:q:W:cjbghpsa8Fp5e9cjF;8;4;W;G;ab9:9cU1:Nggcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPaaa8Fp9spkbbahaocwffagRb:q:W:cjbfhoxdkaqaopbbbpkbbaoczfhoxekaqaopbbdaoRbbghcitpbi:q:G:cjbahRb:q:W:cjbghpsaoRbeggcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPpkbbahaocdffagRb:q:W:cjbfhokalcdfhlaiczfgiaQ6mbkkaohAaoTmoka8EaQfh8Ea5cefg5cl9hmbkdndndndnawTmbaza8Acd4fRbbglciGPlbedwbkaQTmdavcjdfa8Afhlava8Afpbdbh8Jcbhoinalavcj;cbfaofpblbg8KaYaofpblbg8LpmbzeHdOiAlCvXoQrLg8MaLaofpblbg8NaKaofpblbgypmbzeHdOiAlCvXoQrLg8PpmbezHdiOAlvCXorQLg8Fcep9Ta8Fpxeeeeeeeeeeeeeeeegap9op9Hp9rg8Fa8Jp9Ug8Jp9Abbbaladfgla8Ja8Fa8Fpmlvorlvorlvorlvorp9Ug8Jp9Abbbaladfgla8Ja8Fa8FpmwDqkwDqkwDqkwDqkp9Ug8Jp9Abbbaladfgla8Ja8Fa8FpmxmPsxmPsxmPsxmPsp9Ug8Jp9Abbbaladfgla8Ja8Ma8PpmwDKYqk8AExm35Ps8E8Fg8Fcep9Ta8Faap9op9Hp9rg8Fp9Ug8Jp9Abbbaladfgla8Ja8Fa8Fpmlvorlvorlvorlvorp9Ug8Jp9Abbbaladfgla8Ja8Fa8FpmwDqkwDqkwDqkwDqkp9Ug8Jp9Abbbaladfgla8Ja8Fa8FpmxmPsxmPsxmPsxmPsp9Ug8Jp9Abbbaladfgla8Ja8Ka8LpmwKDYq8AkEx3m5P8Es8Fg8Ka8NaypmwKDYq8AkEx3m5P8Es8Fg8LpmbezHdiOAlvCXorQLg8Fcep9Ta8Faap9op9Hp9rg8Fp9Ug8Jp9Abbbaladfgla8Ja8Fa8Fpmlvorlvorlvorlvorp9Ug8Jp9Abbbaladfgla8Ja8Fa8FpmwDqkwDqkwDqkwDqkp9Ug8Jp9Abbbaladfgla8Ja8Fa8FpmxmPsxmPsxmPsxmPsp9Ug8Jp9Abbbaladfgla8Ja8Ka8LpmwDKYqk8AExm35Ps8E8Fg8Fcep9Ta8Faap9op9Hp9rg8Fp9Ugap9Abbbaladfglaaa8Fa8Fpmlvorlvorlvorlvorp9Ugap9Abbbaladfglaaa8Fa8FpmwDqkwDqkwDqkwDqkp9Ugap9Abbbaladfglaaa8Fa8FpmxmPsxmPsxmPsxmPsp9Ug8Jp9AbbbaladfhlaoczfgoaQ6mbxikkaQTmeavcjdfa8Afhlava8Afpbdbh8Jcbhoinalavcj;cbfaofpblbg8KaYaofpblbg8LpmbzeHdOiAlCvXoQrLg8MaLaofpblbg8NaKaofpblbgypmbzeHdOiAlCvXoQrLg8PpmbezHdiOAlvCXorQLg8Fcep:nea8Fpxebebebebebebebebgap9op:bep9rg8Fa8Jp:oeg8Jp9Abbbaladfgla8Ja8Fa8Fpmlvorlvorlvorlvorp:oeg8Jp9Abbbaladfgla8Ja8Fa8FpmwDqkwDqkwDqkwDqkp:oeg8Jp9Abbbaladfgla8Ja8Fa8FpmxmPsxmPsxmPsxmPsp:oeg8Jp9Abbbaladfgla8Ja8Ma8PpmwDKYqk8AExm35Ps8E8Fg8Fcep:nea8Faap9op:bep9rg8Fp:oeg8Jp9Abbbaladfgla8Ja8Fa8Fpmlvorlvorlvorlvorp:oeg8Jp9Abbbaladfgla8Ja8Fa8FpmwDqkwDqkwDqkwDqkp:oeg8Jp9Abbbaladfgla8Ja8Fa8FpmxmPsxmPsxmPsxmPsp:oeg8Jp9Abbbaladfgla8Ja8Ka8LpmwKDYq8AkEx3m5P8Es8Fg8Ka8NaypmwKDYq8AkEx3m5P8Es8Fg8LpmbezHdiOAlvCXorQLg8Fcep:nea8Faap9op:bep9rg8Fp:oeg8Jp9Abbbaladfgla8Ja8Fa8Fpmlvorlvorlvorlvorp:oeg8Jp9Abbbaladfgla8Ja8Fa8FpmwDqkwDqkwDqkwDqkp:oeg8Jp9Abbbaladfgla8Ja8Fa8FpmxmPsxmPsxmPsxmPsp:oeg8Jp9Abbbaladfgla8Ja8Ka8LpmwDKYqk8AExm35Ps8E8Fg8Fcep:nea8Faap9op:bep9rg8Fp:oegap9Abbbaladfglaaa8Fa8Fpmlvorlvorlvorlvorp:oegap9Abbbaladfglaaa8Fa8FpmwDqkwDqkwDqkwDqkp:oegap9Abbbaladfglaaa8Fa8FpmxmPsxmPsxmPsxmPsp:oeg8Jp9AbbbaladfhlaoczfgoaQ6mbxdkkaQTmbcbhocbalcl4gl9Rc8FGhiavcjdfa8Afhrava8Afpbdbhainaravcj;cbfaofpblbg8JaYaofpblbg8KpmbzeHdOiAlCvXoQrLg8LaLaofpblbg8MaKaofpblbg8NpmbzeHdOiAlCvXoQrLgypmbezHdiOAlvCXorQLg8Faip:Rea8Falp:Tep9qg8Faap9rgap9Abbbaradfgraaa8Fa8Fpmlvorlvorlvorlvorp9rgap9Abbbaradfgraaa8Fa8FpmwDqkwDqkwDqkwDqkp9rgap9Abbbaradfgraaa8Fa8FpmxmPsxmPsxmPsxmPsp9rgap9Abbbaradfgraaa8LaypmwDKYqk8AExm35Ps8E8Fg8Faip:Rea8Falp:Tep9qg8Fp9rgap9Abbbaradfgraaa8Fa8Fpmlvorlvorlvorlvorp9rgap9Abbbaradfgraaa8Fa8FpmwDqkwDqkwDqkwDqkp9rgap9Abbbaradfgraaa8Fa8FpmxmPsxmPsxmPsxmPsp9rgap9Abbbaradfgraaa8Ja8KpmwKDYq8AkEx3m5P8Es8Fg8Ja8Ma8NpmwKDYq8AkEx3m5P8Es8Fg8KpmbezHdiOAlvCXorQLg8Faip:Rea8Falp:Tep9qg8Fp9rgap9Abbbaradfgraaa8Fa8Fpmlvorlvorlvorlvorp9rgap9Abbbaradfgraaa8Fa8FpmwDqkwDqkwDqkwDqkp9rgap9Abbbaradfgraaa8Fa8FpmxmPsxmPsxmPsxmPsp9rgap9Abbbaradfgraaa8Ja8KpmwDKYqk8AExm35Ps8E8Fg8Faip:Rea8Falp:Tep9qg8Fp9rgap9Abbbaradfgraaa8Fa8Fpmlvorlvorlvorlvorp9rgap9Abbbaradfgraaa8Fa8FpmwDqkwDqkwDqkwDqkp9rgap9Abbbaradfgraaa8Fa8FpmxmPsxmPsxmPsxmPsp9rgap9AbbbaradfhraoczfgoaQ6mbkka8Aclfg8Aad6mbkdnaCad2goTmbaOavcjdfao;8qbbkdnammbavavcjdfaCcufad2fad;8qbbkaCaHfhHc9:hoaAhPaAmbxlkkaeTmbaDalfhrcbhocuhlinaralaD9RglfaD6mdasaeao9Raoasfae6Eaofgoae6mbkaial9RhPkcbc99axaP9RakSEhoxekc9:hokavcj;kbf8Kjjjjbaokwbz:bjjjbkNsezu8Jjjjjbc;ae9Rgv8Kjjjjbc9:hodnalaeci9UgrcHf6mbcuhoaiRbbgwc;WeGc;Ge9hmbawcsGgDce0mbavc;abfcFecje;8kbav9cu83iUav9cu83i8Wav9cu83iyav9cu83iaav9cu83iKav9cu83izav9cu83iwav9cu83ibaialfc9WfhqaicefgwarfhldnaeTmbcmcsaDceSEhkcbhxcbhmcbhrcbhicbhoindnalaq9nmbc9:hoxikdndnawRbbgDc;Ve0mbavc;abfaoaDcu7gPcl4fcsGcitfgsydlhzasydbhHdndnaDcsGgsak9pmbavaiaPfcsGcdtfydbaxasEhDaxasTgOfhxxekdndnascsSmbcehOasc987asamffcefhDxekalcefhDal8SbbgscFeGhPdndnascu9mmbaDhlxekalcvfhlaPcFbGhPcrhsdninaD8SbbgOcFbGastaPVhPaOcu9kmeaDcefhDascrfgsc8J9hmbxdkkaDcefhlkcehOaPce4cbaPceG9R7amfhDkaDhmkavc;abfaocitfgsaDBdbasazBdlavaicdtfaDBdbavc;abfaocefcsGcitfgsaHBdbasaDBdlaocdfhoaOaifhidnadcd9hmbabarcetfgsaH87ebasclfaD87ebascdfaz87ebxdkabarcdtfgsaHBdbascwfaDBdbasclfazBdbxekdnaDcpe0mbavaiaqaDcsGfRbbgscl4gP9RcsGcdtfydbaxcefgOaPEhDavaias9RcsGcdtfydbaOaPTgzfgOascsGgPEhsaPThPdndnadcd9hmbabarcetfgHax87ebaHclfas87ebaHcdfaD87ebxekabarcdtfgHaxBdbaHcwfasBdbaHclfaDBdbkavaicdtfaxBdbavc;abfaocitfgHaDBdbaHaxBdlavaicefgicsGcdtfaDBdbavc;abfaocefcsGcitfgHasBdbaHaDBdlavaiazfgicsGcdtfasBdbavc;abfaocdfcsGcitfgDaxBdbaDasBdlaocifhoaiaPfhiaOaPfhxxekaxcbalRbbgsEgHaDc;:eSgDfhOascsGhAdndnascl4gCmbaOcefhzxekaOhzavaiaC9RcsGcdtfydbhOkdndnaAmbazcefhxxekazhxavaias9RcsGcdtfydbhzkdndnaDTmbalcefhDxekalcdfhDal8SbegPcFeGhsdnaPcu9kmbalcofhHascFbGhscrhldninaD8SbbgPcFbGaltasVhsaPcu9kmeaDcefhDalcrfglc8J9hmbkaHhDxekaDcefhDkasce4cbasceG9R7amfgmhHkdndnaCcsSmbaDhsxekaDcefhsaD8SbbglcFeGhPdnalcu9kmbaDcvfhOaPcFbGhPcrhldninas8SbbgDcFbGaltaPVhPaDcu9kmeascefhsalcrfglc8J9hmbkaOhsxekascefhskaPce4cbaPceG9R7amfgmhOkdndnaAcsSmbashlxekascefhlas8SbbgDcFeGhPdnaDcu9kmbascvfhzaPcFbGhPcrhDdninal8SbbgscFbGaDtaPVhPascu9kmealcefhlaDcrfgDc8J9hmbkazhlxekalcefhlkaPce4cbaPceG9R7amfgmhzkdndnadcd9hmbabarcetfgDaH87ebaDclfaz87ebaDcdfaO87ebxekabarcdtfgDaHBdbaDcwfazBdbaDclfaOBdbkavc;abfaocitfgDaOBdbaDaHBdlavaicdtfaHBdbavc;abfaocefcsGcitfgDazBdbaDaOBdlavaicefgicsGcdtfaOBdbavc;abfaocdfcsGcitfgDaHBdbaDazBdlavaiaCTaCcsSVfgicsGcdtfazBdbaiaATaAcsSVfhiaocifhokawcefhwaocsGhoaicsGhiarcifgrae6mbkkcbc99alaqSEhokavc;aef8Kjjjjbaok:clevu8Jjjjjbcz9Rhvdnalaecvf9pmbc9:skdnaiRbbc;:eGc;qeSmbcuskav9cb83iwaicefhoaialfc98fhrdnaeTmbdnadcdSmbcbhwindnaoar6mbc9:skaocefhlao8SbbgicFeGhddndnaicu9mmbalhoxekaocvfhoadcFbGhdcrhidninal8SbbgDcFbGaitadVhdaDcu9kmealcefhlaicrfgic8J9hmbxdkkalcefhokabawcdtfadc8Etc8F91adcd47avcwfadceGcdtVglydbfgiBdbalaiBdbawcefgwae9hmbxdkkcbhwindnaoar6mbc9:skaocefhlao8SbbgicFeGhddndnaicu9mmbalhoxekaocvfhoadcFbGhdcrhidninal8SbbgDcFbGaitadVhdaDcu9kmealcefhlaicrfgic8J9hmbxdkkalcefhokabawcetfadc8Etc8F91adcd47avcwfadceGcdtVglydbfgi87ebalaiBdbawcefgwae9hmbkkcbc99aoarSEk;Toio97eue97aec98Ghedndnadcl9hmbaeTmecbhdinababpbbbgicKp:RecKp:Sep;6eglaicwp:RecKp:Sep;6ealp;Geaiczp:RecKp:Sep;6egvp;Gep;Kep;Legopxbbbbbbbbbbbbbbbbp:2egralpxbbbjbbbjbbbjbbbjgwp9op9rp;Keglpxbb;:9cbb;:9cbb;:9cbb;:9calalp;Meaoaop;Meavaravawp9op9rp;Keglalp;Mep;Kep;Kep;Jep;Negvp;Mepxbbn0bbn0bbn0bbn0grp;KepxFbbbFbbbFbbbFbbbp9oaipxbbbFbbbFbbbFbbbFp9op9qalavp;Mearp;Kecwp:RepxbFbbbFbbbFbbbFbbp9op9qaoavp;Mearp;Keczp:RepxbbFbbbFbbbFbbbFbp9op9qpkbbabczfhbadclfgdae6mbxdkkaeTmbcbhdinabczfgDaDpbbbgipxbbbbbbFFbbbbbbFFgwp9oabpbbbgoaipmbediwDqkzHOAKY8AEgvczp:Reczp:Sep;6eglaoaipmlvorxmPsCXQL358E8FpxFubbFubbFubbFubbp9op;6eavczp:Sep;6egvp;Gealp;Gep;Kep;Legipxbbbbbbbbbbbbbbbbp:2egralpxbbbjbbbjbbbjbbbjgqp9op9rp;Keglpxb;:FSb;:FSb;:FSb;:FSalalp;Meaiaip;Meavaravaqp9op9rp;Keglalp;Mep;Kep;Kep;Jep;Negvp;Mepxbbn0bbn0bbn0bbn0grp;KepxFFbbFFbbFFbbFFbbp9oaiavp;Mearp;Keczp:Rep9qgialavp;Mearp;KepxFFbbFFbbFFbbFFbbp9oglpmwDKYqk8AExm35Ps8E8Fp9qpkbbabaoawp9oaialpmbezHdiOAlvCXorQLp9qpkbbabcafhbadclfgdae6mbkkk;2ileue97euo97dnaec98GgiTmbcbheinabcKfpx:ji:1S:ji:1S:ji:1S:ji:1SabpbbbglabczfgvpbbbgopmlvorxmPsCXQL358E8Fgrczp:Segwpxibbbibbbibbbibbbp9qp;6egDp;NegqaDaDp;MegDaDp;KealaopmbediwDqkzHOAKY8AEgDczp:Reczp:Sep;6eglalp;MeaDczp:Sep;6egoaop;Mearczp:Reczp:Sep;6egrarp;Mep;Kep;Kep;Lepxbbbbbbbbbbbbbbbbp:4ep;Jep;Mepxbbn0bbn0bbn0bbn0gDp;KepxFFbbFFbbFFbbFFbbgkp9oaqaop;MeaDp;Keczp:Rep9qgoaqalp;MeaDp;Keakp9oaqarp;MeaDp;Keczp:Rep9qgDpmwDKYqk8AExm35Ps8E8Fglp5eawclp:RegqpEi:T:j83ibavalp5baqpEd:T:j83ibabcwfaoaDpmbezHdiOAlvCXorQLgDp5eaqpEe:T:j83ibabaDp5baqpEb:T:j83ibabcafhbaeclfgeai6mbkkkuee97dnadcd4ae2c98GgeTmbcbhdinababpbbbgicwp:Recwp:Sep;6eaicep:SepxbbjFbbjFbbjFbbjFp9opxbbjZbbjZbbjZbbjZp:Uep;Mepkbbabczfhbadclfgdae6mbkkk:Sodw97euaec98Ghedndnadcl9hmbaeTmecbhdinabpxbbuJbbuJbbuJbbuJabpbbbgicKp:TeglaicYp:Tep9qgvcdp:Teavp9qgvclp:Teavp9qgop;6ep;Negvaicwp:RecKp:SegraipxFbbbFbbbFbbbFbbbgwp9ogDp:Uep;6ep;Mepxbbn0bbn0bbn0bbn0gqp;Kecwp:RepxbFbbbFbbbFbbbFbbp9oavaDarp:Xeaiczp:RecKp:Segip:Uep;6ep;Meaqp;Keawp9op9qavaDaraip:Uep:Xep;6ep;Meaqp;Keczp:RepxbbFbbbFbbbFbbbFbp9op9qavaoalcep:Rep9oalpxebbbebbbebbbebbbp9op9qp;6ep;Meaqp;KecKp:Rep9qpkbbabczfhbadclfgdae6mbxdkkaeTmbcbhdinabczfgkpxbFu9hbFu9hbFu9hbFu9habpbbbglakpbbbgrpmlvorxmPsCXQL358E8Fgvczp:TegqavcHp:Tep9qgicdp:Teaip9qgiclp:Teaip9qgicwp:Teaip9qgop;6ep;NegialarpmbediwDqkzHOAKY8AEgDpxFFbbFFbbFFbbFFbbglp9ograDczp:Segwp:Ueavczp:Reczp:SegDp:Xep;6ep;Mepxbbn0bbn0bbn0bbn0gvp;Kealp9oaiarawaDp:Uep:Xep;6ep;Meavp;Keczp:Rep9qgwaiaoaqcep:Rep9oaqpxebbbebbbebbbebbbp9op9qp;6ep;Meavp;Keczp:ReaiaDarp:Uep;6ep;Meavp;Kealp9op9qgipmwDKYqk8AExm35Ps8E8FpkbbabawaipmbezHdiOAlvCXorQLpkbbabcafhbadclfgdae6mbkkk9teiucbcbydj:G:cjbgeabcifc98GfgbBdj:G:cjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaikkxebcj:Gdklz:zbb",t=new Uint8Array([0,97,115,109,1,0,0,0,1,4,1,96,0,0,3,3,2,0,0,5,3,1,0,1,12,1,0,10,22,2,12,0,65,0,65,0,65,0,252,10,0,0,11,7,0,65,0,253,15,26,11]),n=new Uint8Array([32,0,65,2,1,106,34,33,3,128,11,4,13,64,6,253,10,7,15,116,127,5,8,12,40,16,19,54,20,9,27,255,113,17,42,67,24,23,146,148,18,14,22,45,70,69,56,114,101,21,25,63,75,136,108,28,118,29,73,115]);if(typeof WebAssembly!="object")return{supported:!1};var s=WebAssembly.validate(t)?o(e):o(i),r,a=WebAssembly.instantiate(s,{}).then(function(p){r=p.instance,r.exports.__wasm_call_ctors()});function o(p){for(var b=new Uint8Array(p.length),y=0;y<p.length;++y){var _=p.charCodeAt(y);b[y]=_>96?_-97:_>64?_-39:_+4}for(var S=0,y=0;y<p.length;++y)b[S++]=b[y]<60?n[b[y]]:(b[y]-60)*64+b[++y];return b.buffer.slice(0,S)}function c(p,b,y,_,S,T,v){var w=p.exports.sbrk,F=_+3&-4,P=w(F*S),O=w(T.length),k=new Uint8Array(p.exports.memory.buffer);k.set(T,O);var Y=b(P,_,S,O,T.length);if(Y==0&&v&&v(P,F,S),y.set(k.subarray(P,P+_*S)),w(P-w(0)),Y!=0)throw new Error("Malformed buffer data: "+Y)}var l={NONE:"",OCTAHEDRAL:"meshopt_decodeFilterOct",QUATERNION:"meshopt_decodeFilterQuat",EXPONENTIAL:"meshopt_decodeFilterExp",COLOR:"meshopt_decodeFilterColor"},h={ATTRIBUTES:"meshopt_decodeVertexBuffer",TRIANGLES:"meshopt_decodeIndexBuffer",INDICES:"meshopt_decodeIndexSequence"},u=[],f=0;function d(p){var b={object:new Worker(p),pending:0,requests:{}};return b.object.onmessage=function(y){var _=y.data;b.pending-=_.count,b.requests[_.id][_.action](_.value),delete b.requests[_.id]},b}function m(p){for(var b="self.ready = WebAssembly.instantiate(new Uint8Array(["+new Uint8Array(s)+"]), {}).then(function(result) { result.instance.exports.__wasm_call_ctors(); return result.instance; });self.onmessage = "+g.name+";"+c.toString()+g.toString(),y=new Blob([b],{type:"text/javascript"}),_=URL.createObjectURL(y),S=u.length;S<p;++S)u[S]=d(_);for(var S=p;S<u.length;++S)u[S].object.postMessage({});u.length=p,URL.revokeObjectURL(_)}function x(p,b,y,_,S){for(var T=u[0],v=1;v<u.length;++v)u[v].pending<T.pending&&(T=u[v]);return new Promise(function(w,F){var P=new Uint8Array(y),O=++f;T.pending+=p,T.requests[O]={resolve:w,reject:F},T.object.postMessage({id:O,count:p,size:b,source:P,mode:_,filter:S},[P.buffer])})}function g(p){var b=p.data;self.ready.then(function(y){if(!b.id)return self.close();try{var _=new Uint8Array(b.count*b.size);c(y,y.exports[b.mode],_,b.count,b.size,b.source,y.exports[b.filter]),self.postMessage({id:b.id,count:b.count,action:"resolve",value:_},[_.buffer])}catch(S){self.postMessage({id:b.id,count:b.count,action:"reject",value:S})}})}return{ready:a,supported:!0,useWorkers:function(p){m(p)},decodeVertexBuffer:function(p,b,y,_,S){c(r,r.exports.meshopt_decodeVertexBuffer,p,b,y,_,r.exports[l[S]])},decodeIndexBuffer:function(p,b,y,_){c(r,r.exports.meshopt_decodeIndexBuffer,p,b,y,_)},decodeIndexSequence:function(p,b,y,_){c(r,r.exports.meshopt_decodeIndexSequence,p,b,y,_)},decodeGltfBuffer:function(p,b,y,_,S,T){c(r,r.exports[h[S]],p,b,y,_,r.exports[l[T]])},decodeGltfBufferAsync:function(p,b,y,_,S){return u.length>0?x(p,b,y,h[_],l[S]):a.then(function(){var T=new Uint8Array(p*b);return c(r,r.exports[h[_]],T,p,b,y,r.exports[l[S]]),T})}}})();var Zt=/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)||navigator.maxTouchPoints>1&&Math.min(screen.width,screen.height)<900,mr=new URL("./assets/",document.baseURI).href,pM=new wa,u0=new Map,Lu=0,al=0;function Us(i,{srgb:e=!1,repeat:t=!0,aniso:n=8}={}){let s=i+e;if(u0.has(s))return u0.get(s);Lu++;let r=pM.load(mr+i,()=>{al++},void 0,()=>{al++,console.warn("missing texture",i)});return r.colorSpace=e?tn:qi,t&&(r.wrapS=r.wrapT=qn),r.anisotropy=n,u0.set(s,r),r}var f0=()=>Zt?"tex_s/":"tex/";function mM(i){return{map:Us(f0()+i+"_d.webp",{srgb:!0}),normalMap:Us(f0()+i+"_n.webp"),arm:Us(f0()+i+"_a.webp")}}function Fu(i,e={}){let t=mM(i),n=new ei({map:t.map,normalMap:t.normalMap,aoMap:t.arm,roughnessMap:t.arm,metalnessMap:t.arm,roughness:1,metalness:e.metal?1:0,...e.params});return e.metal||(n.metalnessMap=null),n}var gM=new Pu().setMeshoptDecoder(yg),d0=new Map;async function ol(i){let e=await(await fetch(mr+i+".png")).blob(),t=await createImageBitmap(e,{premultiplyAlpha:"none",colorSpaceConversion:"none"}),n=document.createElement("canvas");n.width=t.width,n.height=t.height;let s=n.getContext("2d",{willReadFrequently:!0});s.drawImage(t,0,0);let r=s.getImageData(0,0,n.width,n.height).data;t.close&&t.close(),n.width=n.height=1;let a=r.length/4,o=new Uint8Array(a*3);for(let l=0,h=0;l<r.length;l+=4)o[h++]=r[l],o[h++]=r[l+1],o[h++]=r[l+2];let c=o[0]|o[1]<<8|o[2]<<16|o[3]<<24;return o.buffer.slice(4,4+c)}function La(i){return d0.has(i)||(Lu++,d0.set(i,ol("models/"+i+".glb").then(e=>gM.parseAsync(e,mr+"models/")).then(e=>(al++,e.scene)))),d0.get(i).then(e=>e.clone(!0))}var Mg=vM([-.659,.743,-.114]),ll={x:0,z:186,heading:Math.PI},p0=6,m0=3,xM=-1;function vM(i){let e=Math.hypot(i[0],i[1],i[2]);return[i[0]/e,i[1]/e,i[2]/e]}function cl(i){let e=i>>>0;return()=>{e=e+1831565813>>>0;let t=Math.imul(e^e>>>15,1|e);return t=t+Math.imul(t^t>>>7,61|t)^t,((t^t>>>14)>>>0)/4294967296}}function Nu(i,e){let t=Math.imul(i|0,374761393)+Math.imul(e|0,668265263)|0;return t=Math.imul(t^t>>>13,1274126177),((t^t>>>16)>>>0)/4294967296}function Fa(i,e){let t=Math.floor(i),n=Math.floor(e),s=i-t,r=e-n,a=s*s*(3-2*s),o=r*r*(3-2*r),c=Nu(t,n),l=Nu(t+1,n),h=Nu(t,n+1),u=Nu(t+1,n+1);return c+(l-c)*a+(h-c)*o+(c-l-h+u)*a*o}function g0(i,e,t=4){let n=0,s=.5;for(let r=0;r<t;r++)n+=s*Fa(i,e),i=i*2.03+17.1,e=e*2.03+9.7,s*=.5;return n}var qr=[{id:"red_sandstone_wall",tint:[1.05,.86,.66],scale:3.2},{id:"old_sandstone_02",tint:[1,.92,.8],scale:2.6},{id:"large_sandstone_blocks_01",tint:[1.02,.84,.62],scale:3.6},{id:"sandstone_blocks_08",tint:[.86,.72,.56],scale:3}],Uu=[{id:"narrows",name:"The Narrows",sub:"where the light comes down in blades",x:0,z:120,r:16},{id:"bridge",name:"The Listening Arch",sub:"every sound returns twice",x:0,z:58,r:10},{id:"basin",name:"The Still Basin",sub:"a square that became a mirror",x:10,z:0,r:26},{id:"court",name:"The Violet Court",sub:"someone still tends this tree",x:-146,z:10,r:20},{id:"tower",name:"The Hollow Tower",sub:"the sun keeps its appointment here",x:156,z:-14,r:9},{id:"bell",name:"The Drowned Campanile",sub:"it rings for whoever passes",x:40,z:-58,r:16},{id:"roost",name:"The Heron's Colonnade",sub:"the old landlord of the lagoon",x:-84,z:-158,r:20},{id:"gate",name:"The Sun Gate",sub:"the city ends; the pillars go on",x:0,z:-292,r:22}];function Sg(i){let e=cl(90210),t=(N,K=e)=>N[Math.floor(K()*N.length)%N.length],n=N=>Object.keys(i).filter(K=>i[K].kind===N),s=n("bay"),r=n("base"),a=n("band"),o=n("cap"),c=n("pier"),l=n("plain"),h=s.filter(N=>(i[N].tags||[]).includes("open")),u=o.filter(N=>(i[N].tags||[]).includes("ruin")),f=o.filter(N=>!u.includes(N)),d=[],m={},x=[],g=[],p=[],b=[],y=[],_=[],S=[],T=[],v=(N,K)=>{(m[N]||(m[N]=[])).push(K)},w=(N,K)=>{let ce=[[N.ux,N.uz],[-N.uz,N.ux],[K.ux,K.uz],[-K.uz,K.ux]];for(let[he,we]of ce){let Je=Math.abs(N.ux*he+N.uz*we)*N.hx+Math.abs(-N.uz*he+N.ux*we)*N.hz,Ue=Math.abs(K.ux*he+K.uz*we)*K.hx+Math.abs(-K.uz*he+K.ux*we)*K.hz;if(Math.abs((K.cx-N.cx)*he+(K.cz-N.cz)*we)>Je+Ue-.3)return!1}return!0},F=[],P=[];function O(N,K,ce,he,we,Je={}){let Ue=[K[1],-K[0]],it={cx:N[0]+K[0]*ce/2+Ue[0]*he/2,cz:N[1]+K[1]*ce/2+Ue[1]*he/2,hx:ce/2,hz:he/2,ux:K[0],uz:K[1]};if(!Je.force){for(let z of F)if(w(it,z))return null}F.push(it);let Ze=Math.floor(e()*1e6),Oe=cl(Ze),lt=Je.stone??Math.floor(Oe()*qr.length),ot={c0:N,d:K,l:Ue,W:ce,D:he,S:we,stone:lt,seed:Ze,fp:it,roofY:m0+p0*we+1,ornate:Je.ornate||[1,0,0,0],y0:Je.y0||0,kind:Je.kind||"house"};d.push(ot);let yt=Math.atan2(K[1],K[0]);g.push({type:"rect",cx:it.cx,cz:it.cz,hx:ce/2+.35,hz:he/2+.35,ux:K[0],uz:K[1]}),ot.y0>0&&g.pop();let X=ot.y0>0?ot.y0:-3;p.push({cx:it.cx,cy:(ot.roofY+X)/2,cz:it.cz,hx:ce/2,hy:(ot.roofY-X)/2,hz:he/2,ux:K[0],uz:K[1],stone:lt}),x.push({cx:it.cx,cy:(ot.roofY+X)/2-.2,cz:it.cz,sx:ce-2.6,sy:ot.roofY-X-.4,sz:he-2.6,rot:-yt,mat:"core",stone:lt}),x.push({cx:it.cx,cy:ot.roofY-.15,cz:it.cz,sx:ce-.5,sy:.3,sz:he-.5,rot:-yt,mat:"roof",stone:lt}),ot.y0>0&&x.push({cx:it.cx,cy:ot.y0+.1,cz:it.cz,sx:ce-.5,sy:.3,sz:he-.5,rot:-yt,mat:"roof",stone:lt});let I=[N,[N[0]+K[0]*ce,N[1]+K[1]*ce],[N[0]+K[0]*ce+Ue[0]*he,N[1]+K[1]*ce+Ue[1]*he],[N[0]+Ue[0]*he,N[1]+Ue[1]*he]],pe=[K,Ue,[-K[0],-K[1]],[-Ue[0],-Ue[1]]],C=[ce,he,ce,he],Le=(Je.ruin??Oe()<.3)&&u.length?t(u,Oe):t(f.length?f:o,Oe),Me=t(a,Oe),V=t(a,Oe),Ee=t(r,Oe),fe=t(r,Oe),Ie=[t(s,Oe),t(s,Oe),t(s,Oe),t(s,Oe)],A=t(l,Oe),M=t(c,Oe);for(let z=0;z<4;z++){if(Je.skip&&Je.skip[z])continue;let de=pe[z],$=I[z],xe=C[z]/4,De=ot.ornate[z],le=Math.atan2(-de[1],de[0]),ue=(Ce,D,ee)=>v(Ce,{x:$[0]+de[0]*D*4,y:ee,z:$[1]+de[1]*D*4,rot:le,stone:lt,seed:(Ze+D*31+Math.floor(ee)*7+z*101)%9973});for(let Ce=0;Ce<xe;Ce++){let D=Math.min(Ce,xe-1-Ce);ot.y0<=0&&ue(De?D%2?fe:Ee:r.includes("base_plain")?"base_plain":Ee,Ce,xM);for(let ee=0;ee<we;ee++){let ie=m0+ee*p0;if(ie<ot.y0-1)continue;ue(ee%2?V:Me,Ce,ie);let Te=A;De?(Te=Ie[(D+ee*2)%(ee===0?2:4)+0],ee===we-1&&h.length&&Oe()<.5&&(Te=h[(D+Ze)%h.length])):Oe()<.12&&(Te=t(l,Oe)),ue(Te,Ce,ie+1)}ue(Me,Ce,ot.roofY-1),ue(Le,Ce,ot.roofY)}if(De&&c.length){let Ce=xe>=5?Math.ceil(xe/2):xe;for(let D=0;D<=xe;D+=Ce)for(let ee=0;ee<we;ee++){let ie=m0+ee*p0+1;if(ie<ot.y0)continue;let Te=D===0?0:D===xe?-1:-.5;v(M,{x:$[0]+de[0]*(D*4+Te),y:ie,z:$[1]+de[1]*(D*4+Te),rot:le,stone:lt,seed:(Ze+D)%9973,out:.06})}}}return ot}function k(N,K,ce={}){let he=Math.hypot(K[0]-N[0],K[1]-N[1]),we=[(K[0]-N[0])/he,(K[1]-N[1])/he],Je=ce.start||0,Ue=[],it=(Ze,Oe)=>{if(Oe-Ze<.5)return;let lt=(Ze+Oe)/2,ot=7+e()*6,yt=N[0]+we[0]*lt+we[1]*.8,X=N[1]+we[1]*lt-we[0]*.8;x.push({cx:yt,cy:ot/2-1.5,cz:X,sx:Oe-Ze+.2,sy:ot+3,sz:1.4,rot:-Math.atan2(we[1],we[0]),mat:"stone",stone:2}),g.push({type:"rect",cx:yt,cz:X,hx:(Oe-Ze)/2+.3,hz:1,ux:we[0],uz:we[1]}),p.push({cx:yt,cy:ot/2,cz:X,hx:(Oe-Ze)/2,hy:ot/2+1,hz:.7,ux:we[0],uz:we[1],stone:2})};for(;Je<he-.5;){let Ze=t(ce.widths||[12,16,16,20,24]);if(Je+Ze>he&&(Ze=Math.floor((he-Je)/4)*4),Ze<8){it(Je,he);break}let Oe=t(ce.depths||[12,16,16,20]),lt=t(ce.storeys||[3,4,4,5]),ot=ce.gaps&&e()<ce.gaps?t([2,3,4]):0;Je+Ze+ot>he&&(ot=0);let yt=[N[0]+we[0]*Je,N[1]+we[1]*Je],X=O(yt,we,Ze,Oe,lt,{ornate:[1,ot?1:0,0,0],...ce.opts});if(!X&&Ze>8&&(Ze=8,ot=0,X=O(yt,we,Ze,12,lt,{ornate:[1,0,0,0],...ce.opts})),!X){it(Je,Je+4),Je+=4;continue}if(Ue.push(X),ce.back!==!1&&P.push([yt,we,Ze,X.D,lt,X.stone]),ot){let I=[yt[0]+we[0]*(Ze+ot/2)+we[1]*2.2,yt[1]+we[1]*(Ze+ot/2)-we[0]*2.2];x.push({cx:I[0],cy:.4,cz:I[1],sx:ot+.4,sy:5.2,sz:.8,rot:-Math.atan2(we[1],we[0]),mat:"stone",stone:X.stone}),g.push({type:"rect",cx:I[0],cz:I[1],hx:ot/2+.4,hz:2.6,ux:we[0],uz:we[1]})}Je+=Ze+ot}return Ue}let Y={storeys:[5,5,6,6,7],widths:[12,16,20],depths:[16,20]};k([-7,204],[-7,62],{...Y,gaps:.45}),k([7,62],[7,204],{...Y,gaps:.15}),k([24,208],[-24,208],{storeys:[6],widths:[16],depths:[12],back:!1}),O([-8,62],[1,0],16,8,6,{ornate:[1,0,1,0],y0:16,force:!0,stone:0,kind:"bridge"});let L={storeys:[3,4,4,5,5],gaps:.2};k([-24,54],[-52,54],L),k([-52,54],[-52,14],L),k([-52,6],[-52,-46],L),k([-52,-46],[-9,-46],L),k([9,-46],[52,-46],L),k([52,-46],[52,-20],L),k([52,-8],[52,54],L),k([52,54],[24,54],L);let H={storeys:[5,6,6],widths:[12,16],depths:[12,16],gaps:.3};k([-120,6],[-68,6],H),k([-68,14],[-120,14],H);let Q={storeys:[2,3,3,4],widths:[12,16,20],depths:[12],gaps:.1,back:!0};k([-120,14],[-120,44],Q),k([-120,44],[-172,44],Q),k([-172,44],[-172,-24],Q),k([-172,-24],[-120,-24],Q),k([-120,-24],[-120,6],Q);let Z={storeys:[3,4,5],gaps:.35,widths:[12,16,20]};k([68,-20],[112,-20],Z),k([112,-8],[68,-8],Z);let ye={storeys:[4,5,6],gaps:.3};k([-9,-62],[-9,-112],ye),k([9,-112],[9,-62],ye),k([-9,-112],[-76,-112],{storeys:[2,3,4],gaps:.5,opts:{ruin:!0}}),k([76,-112],[9,-112],{storeys:[2,3,4],gaps:.5,opts:{ruin:!0}}),O([32,-50],[1,0],8,8,9,{ornate:[1,1,1,1],force:!0,stone:1,kind:"campanile"}),O([-96,-150],[.94,-.34],24,8,2,{ornate:[1,1,1,1],ruin:!0,stone:2,kind:"colonnade"}),O([118,26],[.8,.6],12,12,2,{ornate:[1,1,1,1],ruin:!0,stone:3}),O([-8,-306],[1,0],16,8,5,{ornate:[1,0,1,0],y0:20,force:!0,stone:1,kind:"gate"});for(let[N,K,ce,he,we,Je]of P){let Ue=Math.max(2,we+t([-1,0,1,2,3])),it=t([16,20,24]);O([N[0]+K[1]*he,N[1]-K[0]*he],K,ce,it,Ue,{ornate:[0,0,0,0],skip:[1,0,0,0],stone:Je})}let q=[{x:0,z:58,w:14,depth:8,spring:7.5,top:16,rot:0,stone:0},{x:0,z:-302,w:14,depth:8,spring:11,top:20,rot:0,stone:1}];for(let N of q)for(let K of[-1,1])x.push({cx:N.x+K*(N.w/2+.5),cy:(N.top-4)/2,cz:N.z,sx:1,sy:N.top+4,sz:N.depth,rot:0,mat:"stone",stone:N.stone}),N.z<-200&&(x[x.length-1].sx=5,x[x.length-1].cx=N.x+K*(N.w/2+2.5),g.push({type:"rect",cx:N.x+K*(N.w/2+2.5),cz:N.z,hx:2.7,hz:N.depth/2+.3,ux:1,uz:0}),p.push({cx:N.x+K*(N.w/2+2.5),cy:8,cz:N.z,hx:2.5,hy:12,hz:4,ux:1,uz:0,stone:1}));let ae={x:156,z:-14,half:6,wall:1.3,h:24};{let N=ae,K=cl(77),ce=N.half,he=N.wall,we=(Ue,it,Ze,Oe,lt,ot)=>{x.push({cx:N.x+(Ue+Ze)/2,cy:(lt+ot)/2,cz:N.z+(it+Oe)/2,sx:Math.abs(Ze-Ue),sy:ot-lt,sz:Math.abs(Oe-it),rot:0,mat:"brick",stone:3}),lt<1&&g.push({type:"rect",cx:N.x+(Ue+Ze)/2,cz:N.z+(it+Oe)/2,hx:Math.abs(Ze-Ue)/2+.25,hz:Math.abs(Oe-it)/2+.25,ux:1,uz:0}),p.push({cx:N.x+(Ue+Ze)/2,cy:(lt+ot)/2,cz:N.z+(it+Oe)/2,hx:Math.abs(Ze-Ue)/2,hy:(ot-lt)/2,hz:Math.abs(Oe-it)/2,ux:1,uz:0,stone:3})},Je=(Ue,it,Ze,Oe,lt,ot,yt)=>{for(let I=0;I<8;I++){let pe=I/8,C=(I+1)/8,Fe=N.h-K()*9-(I===0||I===7?0:K()*4),Le=Ue+(Ze-Ue)*pe,Me=it+(Oe-it)*pe,V=Ue+(Ze-Ue)*C,Ee=it+(Oe-it)*C,fe=yt&&C>yt[0]&&pe<yt[1],Ie=[Math.min(Le,V)-0,Math.min(Me,Ee)],A=[Math.max(Le,V),Math.max(Me,Ee)],M=lt?lt>0?Ue-he:Ue:Ie[0],z=lt?lt>0?Ue:Ue+he:A[0],de=ot?ot>0?it-he:it:Ie[1],$=ot?ot>0?it:it+he:A[1];fe?we(M,de,z,$,yt[2]+K()*1.5,Fe):we(M,de,z,$,-3,Fe)}};Je(-ce,-ce,ce,-ce,0,-1,null),Je(ce,-ce,ce,ce,1,0,null),Je(ce,ce,-ce,ce,0,1,[.25,.75,7.5]),Je(-ce,ce,-ce,-ce,-1,0,[.4,.6,9]),T.push({x:N.x+3.5,y:1.6,z:N.z-3.5,id:"tower"})}let be=(N,K,ce,he=.7)=>{y.push({x:N,z:K,r:ce,h:he,seed:Math.floor(e()*999)}),g.push({type:"circle",x:N,z:K,r:ce*.62}),p.push({cyl:1,x:N,z:K,r:ce*.6,y0:-2,y1:he*.6,alb:[.12,.13,.06]})},He=(N,K,ce,he,we={})=>{b.push({x:N,z:K,y:we.y??-.25,kind:ce,s:he,rot:e()*6.283,tilt:(e()-.5)*.16,...we}),we.noCol||g.push({type:"circle",x:N,z:K,r:.35*he}),p.push({cyl:1,x:N,z:K,r:1.5*he,y0:(we.y??0)+1.6*he,y1:(we.y??0)+3.8*he,alb:[.07,.11,.03],leaf:1})},et=["island_tree_01","island_tree_02","island_tree_03","tree_small_02"],te=(N,K,ce,he,we=2,Je=3.2)=>{be(N,K,ce);for(let Ue=0;Ue<he;Ue++){let it=e()*6.283,Ze=Math.sqrt(e())*ce*.55;He(N+Math.cos(it)*Ze,K+Math.sin(it)*Ze,t(et),we+e()*(Je-we),{y:.1})}};te(18,-6,9,3,2.4,3.4),te(-28,24,6,2),te(-30,-28,5,1,2.6,3.2),te(34,30,5,2,1.8,2.6);let Ae=(N,K,ce,he)=>{for(let we=0;we<ce;we++){let Je=(we+e())/ce;He(N[0]+(K[0]-N[0])*Je+(e()-.5)*2+he[0],N[1]+(K[1]-N[1])*Je+(e()-.5)*2+he[1],t(et),1.6+e()*1.5,{y:-.5-e()*.4})}};Ae([-50,50],[-50,-40],7,[3,0]),Ae([50,-40],[50,50],6,[-3,0]),Ae([-45,-44],[-12,-44],3,[0,3]),Ae([14,52],[48,52],3,[0,-3]),Ae([-7,150],[-7,80],2,[1.6,0]),be(-146,10,11,.9),b.push({x:-146,z:10,y:.3,kind:"jacaranda_tree",s:1,rot:1.2,tilt:0,hero:1}),g.push({type:"circle",x:-146,z:10,r:2.2}),p.push({cyl:1,x:-146,z:10,r:10,y0:8,y1:19,alb:[.25,.17,.4],leaf:1}),Ae([-168,40],[-168,-20],4,[3,0]),Ae([-124,-20],[-124,0],2,[-3,0]);for(let N=0;N<26;N++){let K=122+e()*92,ce=-74+e()*128;Math.hypot(K-ae.x,ce-ae.z)<16||K<132&&Math.abs(ce+14)<12||te(K,ce,3.5+e()*3.5,1+Math.floor(e()*3),2,3.6)}for(let N=0;N<30;N++){let K=-1.3+e()*2.6,ce=100+e()*22;He(168+Math.cos(K)*ce*.62,-10+Math.sin(K)*ce*.9,t(et),2.6+e()*1.6,{y:-.4})}te(-52,-150,7,3,2.4,3.6),te(46,-176,8,3,2.2,3.4),te(-118,-214,9,4),te(96,-236,7,3),te(18,-214,5,2),te(-30,-252,6,2),Ae([-70,-116],[-14,-116],5,[0,-3]),Ae([14,-116],[72,-116],5,[0,-3]);let ve=(N,K,ce,he,we={})=>{_.push({x:N,z:K,r:ce,h:he,seed:Math.floor(e()*9999),...we}),we.far||g.push({type:"circle",x:N,z:K,r:ce*.92}),p.push({cyl:1,x:N,z:K,r:ce*.85,y0:-3,y1:Math.min(he,60),alb:[.2,.15,.1]})};ve(-66,-206,15,150),ve(78,-196,19,190),ve(-150,-170,22,170),ve(152,-150,17,140),ve(36,-262,11,120),ve(-96,-288,20,210),ve(120,-300,24,230),ve(-30,-372,26,260),ve(48,-380,16,180);for(let N=0;N<34;N++){let K=Math.PI*(1.02+e()*.96),ce=420+e()*520;ve(Math.cos(K)*ce+(e()-.5)*80,-160+Math.sin(K)*ce*.9,18+e()*30,160+e()*260,{far:1})}for(let N=0;N<16;N++){let K=e()*6.283,ce=380+e()*300,he=Math.cos(K)*ce,we=40+Math.sin(K)*ce;we<-150||ve(he,we,22+e()*30,200+e()*240,{far:1})}for(let N=0;N<12;N++){let K=N/11;ve(226+Math.sin(K*9)*10,-104+K*190,20+e()*8,50+e()*60,{wall:1})}for(let N=0;N<6;N++)ve(128+N*19,-98-N%2*8,15+e()*6,40+e()*50,{wall:1}),ve(128+N*19,74+N%2*8,15+e()*6,40+e()*40,{wall:1});for(let N=0;N<9;N++){let K=N/8;ve(-196-Math.sin(K*7)*12,-120-K*200,22+e()*10,80+e()*90,{wall:1}),ve(196+Math.sin(K*5)*14,-118-K*200,22+e()*10,80+e()*90,{wall:1})}for(let N=0;N<7;N++)ve(-92-N*17,-104+N%2*10-N*2,14+e()*6,45+e()*70,{wall:1}),ve(92+N*17,-104+N%2*10-N*2,14+e()*6,45+e()*70,{wall:1});ve(100,46,15,46,{wall:1}),ve(110,68,16,70,{wall:1}),ve(104,-42,14,52,{wall:1}),ve(110,-68,16,80,{wall:1}),ve(118,-92,14,60,{wall:1}),ve(240,80,30,90,{wall:1}),ve(240,-110,30,110,{wall:1}),ve(214,66,14,60,{wall:1}),T.push({x:-6.2,y:2.3,z:118,id:"narrows"},{x:6.3,y:2,z:60,id:"bridge"},{x:12,y:1.2,z:-3,id:"basin"},{x:-141,y:1.4,z:14,id:"court"},{x:37,y:2.2,z:-51,id:"bell"},{x:-86,y:2.4,z:-151,id:"roost"},{x:7.6,y:2.4,z:-298,id:"gate"});for(let N=0;N<70;N++){let K=d[Math.floor(e()*d.length)];if(!K.ornate[0]||K.y0>0)continue;let ce=1+e()*(K.W-2),he=.9+e()*.8;S.push({kind:t(["post","post","post","pot","crate","barrel"]),x:K.c0[0]+K.d[0]*ce-K.l[0]*he,z:K.c0[1]+K.d[1]*ce-K.l[1]*he,rot:e()*6.28,s:.8+e()*.5,seed:N})}return{blocks:d,inst:m,boxes:x,colliders:g,proxies:p,trees:b,islets:y,pillars:_,props:S,lanterns:T,arches:q,tower:ae,bounds:{x0:-330,x1:330,z0:-420,z1:260}}}function wg(i){let t=new Map,n=(a,o)=>a*4096+o;for(let a of i){let o=a.type==="circle"?a.r:Math.hypot(a.hx,a.hz),c=a.type==="circle"?a.x:a.cx,l=a.type==="circle"?a.z:a.cz;for(let h=Math.floor((c-o-8)/16);h<=Math.floor((c+o+8)/16);h++)for(let u=Math.floor((l-o-8)/16);u<=Math.floor((l+o+8)/16);u++){let f=n(h+2048,u+2048);(t.get(f)||t.set(f,[]).get(f)).push(a)}}function s(a,o){let c=t.get(n(Math.floor(a/16)+2048,Math.floor(o/16)+2048)),l=8;if(!c)return l;for(let h of c){let u;if(h.type==="circle")u=Math.hypot(a-h.x,o-h.z)-h.r;else{let f=a-h.cx,d=o-h.cz,m=Math.abs(f*h.ux+d*h.uz)-h.hx,x=Math.abs(-f*h.uz+d*h.ux)-h.hz;u=Math.hypot(Math.max(m,0),Math.max(x,0))+Math.min(Math.max(m,x),0)}u<l&&(l=u)}return l}function r(a,o,c){let h=s(a+.25,o)-s(a-.25,o),u=s(a,o+.25)-s(a,o-.25),f=Math.hypot(h,u)||1;return c[0]=h/f,c[1]=u/f,c}return{dist:s,grad:r}}function Eg(i,e){if(e>-112)return 0;let t=Math.hypot(i/185,(e+228)/150);return Math.max(0,t-1)}var Xr=new U(...Mg),x0=new at(1,.86,.66).multiplyScalar(15),Ou=new Pi(1,1);Ou.compareFunction=Yo;var hl=new Br(new Uint8Array([128,128,128,255]),1,1,1);hl.needsUpdate=!0;var fn={slSunDir:{value:Xr.clone()},slSunCol:{value:x0.clone()},slFar:{value:Ou},slFarMat:{value:new $e},slFarTexel:{value:1/4096},slNear:{value:Ou},slNearMat:{value:new $e},slNearTexel:{value:1/2048},slBoat:{value:Ou},slBoatMat:{value:new $e},slP0:{value:hl},slP1:{value:hl},slP2:{value:hl},slP3:{value:hl},slPMin:{value:new U},slPInv:{value:new U(1,1,1)},slPOn:{value:0},slPScale:{value:8},slAmbSky:{value:new at(.55,.72,1).multiplyScalar(2.2)},slAmbGround:{value:new at(.5,.42,.3).multiplyScalar(.7)},slTime:{value:0},slNoise:{value:null},slCaustic:{value:1},slWind:{value:new Pt(0,0,1,0)}},ul=`
uniform vec3 slSunDir; uniform vec3 slSunCol;
uniform highp sampler2DShadow slFar; uniform mat4 slFarMat; uniform float slFarTexel;
uniform highp sampler2DShadow slNear; uniform mat4 slNearMat; uniform float slNearTexel;
uniform highp sampler2DShadow slBoat; uniform mat4 slBoatMat;
uniform highp sampler3D slP0; uniform highp sampler3D slP1; uniform highp sampler3D slP2; uniform highp sampler3D slP3;
uniform vec3 slPMin; uniform vec3 slPInv; uniform float slPOn; uniform float slPScale;
uniform vec3 slAmbSky; uniform vec3 slAmbGround; uniform float slTime; uniform sampler2D slNoise;
float slPcf(highp sampler2DShadow m, vec3 c, float r){
  float s = texture(m, c);
  s += texture(m, c + vec3( 0.94, 0.34, 0.) * r); s += texture(m, c + vec3(-0.34, 0.94, 0.) * r);
  s += texture(m, c + vec3(-0.94,-0.34, 0.) * r); s += texture(m, c + vec3( 0.34,-0.94, 0.) * r);
  s += texture(m, c + vec3( 0.47,-0.47, 0.) * r * 0.5); s += texture(m, c + vec3(-0.47, 0.47, 0.) * r * 0.5);
  return s / 7.0; }
float slFarShadow(vec3 wp){ vec4 c = slFarMat * vec4(wp, 1.0); if (c.x < 0.002 || c.y < 0.002 || c.x > 0.998 || c.y > 0.998 || c.z > 1.0) return 1.0; return texture(slFar, c.xyz); }
float slShadow(vec3 wp, vec3 n){
  float ndl = dot(n, slSunDir);
  vec3 p = wp + n * (0.05 + 0.10 * (1.0 - abs(ndl)));
  vec4 c = slNearMat * vec4(p, 1.0); float s;
  vec2 e = abs(c.xy - 0.5);
  float inNear = step(max(e.x, e.y), 0.485) * step(c.z, 1.0) * step(0.0, c.z);
  if (inNear > 0.5) { s = slPcf(slNear, vec3(c.xy, c.z - 0.0006), slNearTexel * 1.6); }
  else { p = wp + n * (0.22 + 0.4 * (1.0 - abs(ndl))); c = slFarMat * vec4(p, 1.0);
    if (c.x < 0.002 || c.y < 0.002 || c.x > 0.998 || c.y > 0.998 || c.z > 1.0) s = 1.0; else s = slPcf(slFar, vec3(c.xy, c.z - 0.0005), slFarTexel * 1.5); }
  vec4 b = slBoatMat * vec4(wp + n * 0.03, 1.0);
  if (b.x > 0.01 && b.y > 0.01 && b.x < 0.99 && b.y < 0.99 && b.z < 1.0 && b.z > 0.0) s *= slPcf(slBoat, vec3(b.xy, b.z - 0.002), 1.3 / 1024.0);
  return s; }
// baked irradiance volume: rgb = irradiance arriving on a surface facing n, a = sky visibility
vec4 slProbe(vec3 wp, vec3 n){
  if (slPOn < 0.5) { float k = n.y * 0.5 + 0.5; return vec4(mix(slAmbGround, slAmbSky, k), 1.0); }
  vec3 q = (wp + n * 1.4 - slPMin) * slPInv; q = clamp(q, vec3(0.004), vec3(0.996));
  vec4 a = texture(slP0, q); vec3 L0 = a.rgb * a.rgb * slPScale;
  vec3 dx = texture(slP1, q).rgb * 2.0 - 1.0, dy = texture(slP2, q).rgb * 2.0 - 1.0, dz = texture(slP3, q).rgb * 2.0 - 1.0;
  vec3 E = L0 * max(vec3(0.12), 1.0 + 2.0 * (dx * n.x + dy * n.y + dz * n.z));
  return vec4(E, a.a); }
`,_M=`varying vec3 vSLWorld; uniform float slTime;
`,yM=`
  { vec4 slW = vec4(transformed, 1.0);
    #ifdef USE_INSTANCING
      slW = instanceMatrix * slW;
    #endif
    vSLWorld = (modelMatrix * slW).xyz; }
`,MM=`
#if defined( RE_IndirectDiffuse )
  { vec3 slN = inverseTransformDirection(normal, viewMatrix);
    vec4 slP = slProbe(vSLWorld, slN);
    irradiance = slP.rgb * slIndirectScale; iblIrradiance = vec3(0.0);
    #if defined( RE_IndirectSpecular )
      radiance *= mix(0.25, 1.0, slP.a) * slSpecScale;
    #endif
  }
#endif
`;function Na(i,e={}){if(i.userData.slPatched)return i;i.userData.slPatched=!0;let t=i.onBeforeCompile,n=(i.customProgramCacheKey?i.customProgramCacheKey():"")+"|sl|"+(e.key||""),s=i.userData.translucent||0;return i.onBeforeCompile=(r,a)=>{t&&t(r,a),Object.assign(r.uniforms,fn,e.uniforms||{}),r.vertexShader=r.vertexShader.replace("#include <common>",`#include <common>
`+_M+(e.vertexPars||"")).replace("#include <project_vertex>",(e.vertexPre||"")+`#include <project_vertex>
`+yM+(e.vertexPost||""));let o=Rt.lights_fragment_begin.replace("getDirectionalLightInfo( directionalLight, directLight );",`getDirectionalLightInfo( directionalLight, directLight );
       { vec3 slNg = inverseTransformDirection(nonPerturbedNormal, viewMatrix); slSunVis = slShadow(vSLWorld, slNg) * slDirectScale; directLight.color *= slSunVis; }`);s&&(o+=`
{ vec3 slN = inverseTransformDirection(normal, viewMatrix); float back = max(0.0, -dot(slN, slSunDir)); reflectedLight.directDiffuse += material.diffuseColor * slSunCol * (back * ${s.toFixed(2)} * 0.32) * slSunVisBack(vSLWorld); }
`),r.fragmentShader=r.fragmentShader.replace("#include <common>",`#include <common>
varying vec3 vSLWorld;
float slSunVis = 1.0; float slDirectScale = 1.0; float slIndirectScale = 1.0; float slSpecScale = 1.0;
`+ul+`float slSunVisBack(vec3 wp){ return slShadow(wp, -slSunDir * 0.0 + slSunDir * 0.6); }
`+(e.fragmentPars||"")).replace("#include <lights_fragment_begin>",o).replace("#include <lights_fragment_end>",MM+"#include <lights_fragment_end>"),e.fragment&&(r.fragmentShader=e.fragment(r.fragmentShader)),e.vertex&&(r.vertexShader=e.vertex(r.vertexShader))},i.customProgramCacheKey=()=>n+s,i.needsUpdate=!0,i}var b0=new Map,SM=new or({side:Dn});function Tg(i){return i.userData.depthMaterial?i.userData.depthMaterial:!(i.alphaTest>0)||!i.map?SM:(b0.has(i)||b0.set(i,new or({map:i.map,alphaTest:i.alphaTest,side:Dn})),b0.get(i))}var Bu=class{constructor(e,{farSize:t=4096,nearSize:n=2048,boatSize:s=1024}={}){this.r=e,this.nearRange=34,this.nearCenter=new U(1e9,0,0);let r=a=>{let o=new rn(a,a,{depthBuffer:!0,format:bn,type:li,minFilter:nn,magFilter:nn});return o.depthTexture=new Pi(a,a,Ei),o.depthTexture.compareFunction=Yo,o.depthTexture.minFilter=o.depthTexture.magFilter=Bt,o};this.far=r(t),this.near=r(n),this.boat=r(s),fn.slFarTexel.value=1/t,fn.slNearTexel.value=1/n,this.camFar=new wi,this.camNear=new wi,this.camBoat=new wi,this.camFar.layers.set(2),this.camNear.layers.set(2),this.camBoat.layers.set(3),this.bias=new $e().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),this.casters=[]}_fit(e,t,n,s,r,a){let o=Math.abs(Xr.y)>.95?new U(1,0,0):new U(0,1,0);if(e.position.copy(t).addScaledVector(Xr,r*.5),e.up.copy(o),e.lookAt(t),e.updateMatrixWorld(),a){let c=e.matrixWorldInverse.copy(e.matrixWorld).invert(),l=t.clone().applyMatrix4(c),h=n*2/a,u=l.x-Math.round(l.x/h)*h,f=l.y-Math.round(l.y/h)*h;e.position.addScaledVector(new U().setFromMatrixColumn(e.matrixWorld,0),-u).addScaledVector(new U().setFromMatrixColumn(e.matrixWorld,1),-f),e.updateMatrixWorld()}e.left=-n,e.right=n,e.top=s,e.bottom=-s,e.near=.5,e.far=r,e.updateProjectionMatrix(),e.matrixWorldInverse.copy(e.matrixWorld).invert()}_render(e,t,n,s){let r=this.r,a=this.casters;for(let u of a)u.userData._m=u.material,u.material=Array.isArray(u.material)?u.material.map(Tg):Tg(u.material);let o=e.background;e.background=null;let c=r.getRenderTarget(),l=r.getClearColor(new at),h=r.getClearAlpha();r.setRenderTarget(n),r.setClearColor(16777215,1),r.clear(),r.render(e,t),r.setRenderTarget(c),r.setClearColor(l,h),e.background=o;for(let u of a)u.material=u.userData._m;s.value.copy(this.bias).multiply(t.projectionMatrix).multiply(t.matrixWorldInverse)}collect(e){this.casters.length=0,e.traverse(t=>{t.isMesh&&t.layers.mask&12&&this.casters.push(t)})}renderFar(e,t){let n=new U((t.x0+t.x1)/2,20,(t.z0+t.z1)/2),s=Math.hypot(t.x1-t.x0,t.z1-t.z0)/2;this._fit(this.camFar,n,s,s*.9,900,0),this._render(e,this.camFar,this.far,fn.slFarMat),fn.slFar.value=this.far.depthTexture}needNear(e){return this.nearCenter.distanceToSquared(e)>36}renderNear(e,t){this.nearCenter.copy(t),this._fit(this.camNear,new U(t.x,8,t.z),this.nearRange,this.nearRange,400,this.near.width),this._render(e,this.camNear,this.near,fn.slNearMat),fn.slNear.value=this.near.depthTexture}renderBoat(e,t){this._fit(this.camBoat,new U(t.x,3,t.z),9,9,60,0),this._render(e,this.camBoat,this.boat,fn.slBoatMat),fn.slBoat.value=this.boat.depthTexture}};var ec=[...qr.map(i=>i.id),"medieval_blocks_05","mossy_sandstone","cliff_side","rock_face_03","brown_mud_leaves_01","coast_sand_rocks_02","mossy_rock","plastered_stone_wall"],Ua=Object.fromEntries(ec.map((i,e)=>[i,e])),wM=[...qr.map(i=>i.tint),[.95,.74,.58],[1,1,1],[.92,.9,.86],[.95,.9,.84],[1,1,1],[1.5,1.4,1.2],[1,1,1],[1.6,1.4,1.2]];async function EM(i){let t=await(await fetch(i)).blob();return createImageBitmap(t,{colorSpaceConversion:"none"})}async function Ag(i){let e=Zt?512:1024,t=Zt?"tex_s/":"tex/",n=c=>{let l=new xa(new Uint8Array(e*e*4*ec.length),e,e,ec.length);return l.format=bn,l.colorSpace=c?tn:qi,l.wrapS=l.wrapT=qn,l.minFilter=kn,l.magFilter=Bt,l.generateMipmaps=!0,l.anisotropy=8,l},s={alb:n(!0),nor:n(!1),arm:n(!1)},r=new OffscreenCanvas(e,e),a=r.getContext("2d",{willReadFrequently:!0}),o=0;return await Promise.all(ec.flatMap((c,l)=>[["d","alb"],["n","nor"],["a","arm"]].map(async([h,u])=>{let f=await EM(mr+t+c+"_"+h+".webp");a.globalCompositeOperation="copy",a.drawImage(f,0,0,e,e);let d=a.getImageData(0,0,e,e).data;s[u].image.data.set(d,l*e*e*4),s[u].needsUpdate=!0,f.close(),i&&i(++o/(ec.length*3))}))),s}function Rg(){let e=new Uint8Array(262144),t=(r,a,o)=>{let c=Math.imul(r,374761393)+Math.imul(a,668265263)+Math.imul(o,2147483647)|0;return c=Math.imul(c^c>>>13,1274126177),((c^c>>>16)>>>0)/4294967296},n=(r,a,o,c)=>{let l=Math.floor(r),h=Math.floor(a),u=r-l,f=a-h,d=u*u*(3-2*u),m=f*f*(3-2*f),x=(g,p)=>t((g%o+o)%o,(p%o+o)%o,c);return x(l,h)*(1-d)*(1-m)+x(l+1,h)*d*(1-m)+x(l,h+1)*(1-d)*m+x(l+1,h+1)*d*m};for(let r=0;r<256;r++)for(let a=0;a<256;a++)for(let o=0;o<4;o++){let c=0,l=.5,h=8,u=0;for(let f=0;f<5;f++)c+=l*n(a/256*h,r/256*h,h,o*17+f),u+=l,l*=.5,h*=2;e[(r*256+a)*4+o]=Math.max(0,Math.min(255,((c/u-.5)*1.9+.5)*255))}let s=new hs(e,256,256,bn);return s.wrapS=s.wrapT=qn,s.minFilter=kn,s.magFilter=Bt,s.generateMipmaps=!0,s.needsUpdate=!0,s}var TM=`
uniform highp sampler2DArray tAlb; uniform highp sampler2DArray tNor; uniform highp sampler2DArray tArm;
uniform vec3 uTint[${ec.length}];
uniform float slCaustic;
#ifdef FACADE
uniform sampler2D tAtlasN; uniform sampler2D tAtlasM; varying vec2 vAUv;
#endif
varying vec3 sT; varying vec3 sB; varying vec3 sN; varying vec4 vInst;
vec3 slAlb; float slRough; float slAO; vec3 slWN; vec3 slGN; float slWet;
`,AM=`
{
  vec3 T = normalize(sT), Bv = normalize(sB), Nn = normalize(sN);
  vec3 p = vec3(dot(vSLWorld, T), dot(vSLWorld, Bv), dot(vSLWorld, Nn));
  float y = vSLWorld.y;
  #ifdef FACADE
    vec4 an = texture2D(tAtlasN, vAUv); vec4 am = texture2D(tAtlasM, vAUv);
    if (am.g < 0.5) discard;
    vec3 nl = normalize(an.xyz * 2.0 - 1.0);
    float aoA = am.r, curv = am.a, orn = am.b;
  #else
    vec3 nl = Nn; T = vec3(1.0, 0.0, 0.0); Bv = vec3(0.0, 1.0, 0.0); Nn = vec3(0.0, 0.0, 1.0); p = vSLWorld; float aoA = 1.0, curv = 0.5, orn = 0.0;
  #endif
  float layer = floor(vInst.x + 0.5), sc = vInst.z, seed = vInst.y;
  vec3 w = pow(abs(nl), vec3(5.0)); w /= (w.x + w.y + w.z);
  vec2 uz = p.xy / sc + seed * 7.3, ux = p.zy / sc + seed * 3.1, uy = p.xz / sc;
  vec3 alb = texture(tAlb, vec3(uz, layer)).rgb * w.z + texture(tAlb, vec3(ux, layer)).rgb * w.x + texture(tAlb, vec3(uy, layer)).rgb * w.y;
  // break the repeat with a larger, rotated copy
  vec4 nz = texture2D(slNoise, p.xy / 19.0 + seed), nz2 = texture2D(slNoise, vec2(p.x / 2.9 + seed * 5.0, p.y / 23.0)), nz3 = texture2D(slNoise, p.xy / 3.7 + p.z * 0.11);
  vec3 alb2 = texture(tAlb, vec3(mat2(0.8, 0.6, -0.6, 0.8) * (uz * 0.41) + 0.37, layer)).rgb;
  alb = mix(alb, alb2 * (0.5 + alb), 0.32 * smoothstep(0.3, 0.7, nz.g) * w.z);
  vec2 ud = w.z > max(w.x, w.y) ? uz : (w.x > w.y ? ux : uy);
  vec3 tn = texture(tNor, vec3(ud, layer)).xyz * 2.0 - 1.0; vec3 arm = texture(tArm, vec3(ud, layer)).rgb;
  vec3 nd = w.z > max(w.x, w.y) ? vec3(nl.xy + tn.xy * 0.9, nl.z) : (w.x > w.y ? vec3(nl.x, nl.y + tn.y * 0.9, nl.z + tn.x * 0.9) : vec3(nl.x + tn.x * 0.9, nl.y, nl.z + tn.y * 0.9));
  nd = normalize(nd);
  alb *= uTint[int(layer)] * vInst.w;
  // per-block and large-scale tone
  alb *= 0.80 + 0.42 * nz.r; alb = mix(alb, alb * vec3(1.08, 0.97, 0.86), nz.b);
  float rough = mix(0.72, 1.0, arm.g);
  float ao = aoA * mix(1.0, arm.r, 0.7);
  // dirt gathers in the cut; arrises wear pale
  alb *= mix(vec3(0.36, 0.31, 0.27), vec3(1.0), smoothstep(0.15, 0.92, aoA));
  alb *= 1.0 + 0.30 * smoothstep(0.56, 0.78, curv) - 0.16 * smoothstep(0.44, 0.25, curv);
  alb = mix(alb, alb * vec3(1.10, 0.98, 0.80), orn * 0.5);
  // run-off streaks under ledges
  float streak = smoothstep(0.52, 0.86, nz2.g) * smoothstep(0.2, 0.75, nz.a);
  alb *= mix(vec3(1.0), vec3(0.50, 0.47, 0.42), streak * 0.75 * w.z);
  // lichen and moss on anything that faces the sky, thicker low down and in the damp
  float up = smoothstep(0.30, 0.75, nl.y);
  float damp = mix(1.0, 0.35, smoothstep(2.0, 26.0, y));
  float moss = clamp(up * (0.35 + 0.9 * nz3.r) * damp + smoothstep(0.72, 0.9, nz3.g * damp) * 0.5 * (1.0 - aoA + 0.3), 0.0, 1.0);
  vec3 mossCol = mix(vec3(0.085, 0.105, 0.03), vec3(0.20, 0.19, 0.07), nz3.b);
  alb = mix(alb, mossCol, moss * 0.85); rough = mix(rough, 1.0, moss);
  alb = mix(alb, alb * 1.25 + 0.03, up * (1.0 - moss) * 0.5);                         // pale dust and droppings on dry ledges
  // the tide: algae, a dark wet band, a salt line
  float tide = 0.45 + 0.5 * nz2.r + 0.25 * nz.g;
  float algae = smoothstep(tide + 0.9, tide * 0.4, y);
  alb = mix(alb, vec3(0.045, 0.075, 0.03) + alb * 0.25, algae * 0.9);
  float salt = smoothstep(0.25, 0.0, abs(y - tide - 0.75)) * 0.3 * nz3.a; alb = mix(alb, vec3(0.62, 0.58, 0.5), salt);
  slWet = smoothstep(tide * 0.7 + 0.25, 0.02, y);
  alb *= mix(1.0, 0.42, slWet); rough = mix(rough, 0.42, slWet); nd = normalize(mix(nd, nl, slWet * 0.6));
  // high walls bleach a little
  alb = mix(alb, vec3(dot(alb, vec3(0.33))) * 1.08, 0.14 * smoothstep(8.0, 40.0, y));
  slAlb = alb; slRough = rough; slAO = ao;
  slWN = normalize(T * nd.x + Bv * nd.y + Nn * nd.z);
  #ifdef FACADE
    slGN = Nn;
  #else
    slGN = nl;
  #endif
  slDirectScale = mix(0.55, 1.0, smoothstep(0.1, 0.8, aoA));
  diffuseColor.rgb = slAlb;
}
`,RM=`
  reflectedLight.indirectDiffuse *= slAO; reflectedLight.indirectSpecular *= slAO * slAO;
  { // light thrown up by the moving water onto sunlit stone near the surface
    float h = vSLWorld.y; float k = smoothstep(4.5, 0.2, h) * step(0.0, h) * slCaustic * 0.55;
    if (k > 0.001) { vec3 wp = vec3(vSLWorld.x, 0.15, vSLWorld.z) + slGN * (1.0 + h * 0.6);
      float lit = slFarShadow(wp);
      vec2 cu = vec2(dot(vSLWorld, normalize(sT)), h) * 0.55;
      float c1 = texture2D(slNoise, cu * 0.5 + vec2(slTime * 0.021, slTime * 0.034)).r, c2 = texture2D(slNoise, cu * 0.5 * 1.7 - vec2(slTime * 0.027, -slTime * 0.019)).g;
      float ca = pow(1.0 - abs(c1 - c2) * 2.2, 6.0);
      reflectedLight.directDiffuse += slAlb * slSunCol * (0.040 * ca * k * lit); } }
`;function v0(i,{facade:e=!1,atlasN:t=null,atlasM:n=null}={}){let s=new ei({color:16777215,roughness:1,metalness:0});s.defines=e?{FACADE:1}:{};let r={tAlb:{value:i.alb},tNor:{value:i.nor},tArm:{value:i.arm},uTint:{value:wM.map(a=>new U(...a))},slCaustic:fn.slCaustic};if(e&&(r.tAtlasN={value:t},r.tAtlasM={value:n}),Na(s,{key:"stone"+(e?"F":"G"),uniforms:r,vertexPars:`attribute vec4 aInst; varying vec3 sT; varying vec3 sB; varying vec3 sN; varying vec4 vInst;
#ifdef FACADE
varying vec2 vAUv;
#endif
`,vertexPost:`
      vInst = aInst;
      #ifdef FACADE
        vAUv = uv;
        mat3 slM = mat3(modelMatrix);
        #ifdef USE_INSTANCING
          slM = slM * mat3(instanceMatrix);
        #endif
        sT = slM[0]; sB = slM[1]; sN = slM[2];
      #else
        vec3 slWn = normalize(mat3(modelMatrix) * normal);
        sN = slWn; sT = normalize(abs(slWn.y) > 0.9 ? vec3(1.0, 0.0, 0.0) : cross(vec3(0.0, 1.0, 0.0), slWn)); sB = cross(sN, sT);
      #endif
    `,fragmentPars:TM,fragment:a=>a.replace("#include <map_fragment>",AM).replace("#include <roughnessmap_fragment>","float roughnessFactor = slRough;").replace("#include <normal_fragment_maps>","normal = normalize(mat3(viewMatrix) * slWN); nonPerturbedNormal = normalize(mat3(viewMatrix) * slGN);").replace("#include <aomap_fragment>",RM)}),e){let a=new or({alphaMap:n,alphaTest:.5,side:Dn});s.userData.depthMaterial=a}return s}var Cg=2,M0=i=>(i.layers.enable(Cg),i),_0=class{constructor(e,t,n,s,r){this.pieces=[];let a=new Float32Array(s,0,n.verts*3),o=new Uint16Array(s,n.verts*12,n.indices),c=new $e,l=new U;for(let[h,u]of Object.entries(t.inst)){let f=n.pieces[h];if(!f||!u.length)continue;let d=u.length,m=new Float32Array(d*16),x=new Float32Array(d*4),g=new Float32Array(d*3);u.forEach((b,y)=>{c.makeRotationY(b.rot);let _=b.out||0;c.setPosition(b.x+Math.sin(b.rot)*_,b.y,b.z+Math.cos(b.rot)*_),c.toArray(m,y*16),l.set(f.w/2,f.h/2,0).applyMatrix4(c),g[y*3]=l.x,g[y*3+1]=l.y,g[y*3+2]=l.z,x[y*4]=b.stone,x[y*4+1]=b.seed%997/997,x[y*4+2]=qr[b.stone].scale,x[y*4+3]=1});let p=f.lods.map(b=>{let y=new Jt,_=a.subarray(b.v*3,(b.v+b.nv)*3);y.setAttribute("position",new zt(_,3));let S=new Float32Array(b.nv*2),T=new Float32Array(b.nv*3);for(let F=0;F<b.nv;F++)S[F*2]=f.rect[0]+_[F*3]/f.w*f.rect[2],S[F*2+1]=f.rect[1]+_[F*3+1]/f.h*f.rect[3],T[F*3+2]=1;y.setAttribute("uv",new zt(S,2)),y.setAttribute("normal",new zt(T,3)),y.setIndex(new zt(o.subarray(b.i,b.i+b.ni),1));let v=new us(new Float32Array(d*4),4);v.setUsage(pr),y.setAttribute("aInst",v);let w=new fs(y,r,d);return w.instanceMatrix.setUsage(pr),w.frustumCulled=!1,w.count=0,w.matrixAutoUpdate=!1,M0(w),e.add(w),w});this.pieces.push({name:h,n:d,mats:m,inst:x,cen:g,lods:p,rad:Math.hypot(f.w,f.h)/2+.8})}this.d0=Zt?14:22,this.d1=Zt?90:150}_fill(e){let t=0;for(let n of this.pieces){let s=[0,0,0];for(let r=0;r<n.n;r++){let a=e(n,r);if(a<0)continue;let o=n.lods[a],c=s[a]++;o.instanceMatrix.array.set(n.mats.subarray(r*16,r*16+16),c*16),o.geometry.attributes.aInst.array.set(n.inst.subarray(r*4,r*4+4),c*4)}for(let r=0;r<3;r++){let a=n.lods[r];if(a.count=s[r],s[r]){let o=a.instanceMatrix,c=a.geometry.attributes.aInst;o.clearUpdateRanges(),o.addUpdateRange(0,s[r]*16),o.needsUpdate=!0,c.clearUpdateRanges(),c.addUpdateRange(0,s[r]*4),c.needsUpdate=!0,t+=s[r]*a.geometry.index.count/3}}}this.tris=t}update(e,t,n=1,s=1){let r=e.x,a=e.y,o=e.z,c=this.d0*this.d0*n,l=this.d1*this.d1*s,h=this._s||(this._s=new In);this._fill((u,f)=>{let d=u.cen[f*3],m=u.cen[f*3+1],x=u.cen[f*3+2];h.center.set(d,m,x),h.radius=u.rad;let g=!1;for(let b of t)if(b.intersectsSphere(h)){g=!0;break}if(!g)return-1;let p=(d-r)*(d-r)+(m-a)*(m-a)*.25+(x-o)*(x-o);return p<c?0:p<l?1:2})}setAll(e){this._fill(()=>e)}setNear(e,t){let n=t*t;this._fill((s,r)=>{let a=s.cen[r*3]-e.x,o=s.cen[r*3+2]-e.z,c=a*a+o*o;return c<n?0:c<n*9?1:-1})}},fl=class{constructor(){this.p=[],this.n=[],this.a=[],this.i=[]}quad(e,t,n,s,r,a){let o=this.p.length/3;this.p.push(...e,...t,...n,...s);for(let c=0;c<4;c++)this.n.push(...r),this.a.push(...a);this.i.push(o,o+1,o+2,o,o+2,o+3)}tri(e,t,n,s,r){let a=this.p.length/3;this.p.push(...e,...t,...n);for(let o=0;o<3;o++)this.n.push(...s),this.a.push(...r);this.i.push(a,a+1,a+2)}box(e,t,n,s,r,a,o,c){let l=Math.cos(o),h=Math.sin(o),u=s/2,f=r/2,d=a/2,m=(g,p,b)=>[e+g*l+b*h,t+p,n-g*h+b*l],x=(g,p,b)=>[g*l+b*h,p,-g*h+b*l];this.quad(m(-u,-f,d),m(u,-f,d),m(u,f,d),m(-u,f,d),x(0,0,1),c),this.quad(m(u,-f,-d),m(-u,-f,-d),m(-u,f,-d),m(u,f,-d),x(0,0,-1),c),this.quad(m(u,-f,d),m(u,-f,-d),m(u,f,-d),m(u,f,d),x(1,0,0),c),this.quad(m(-u,-f,-d),m(-u,-f,d),m(-u,f,d),m(-u,f,-d),x(-1,0,0),c),this.quad(m(-u,f,d),m(u,f,d),m(u,f,-d),m(-u,f,-d),[0,1,0],c)}mesh(e){let t=new Jt;t.setAttribute("position",new Ot(this.p,3)),t.setAttribute("normal",new Ot(this.n,3)),t.setAttribute("aInst",new Ot(this.a,4)),t.setIndex(this.p.length/3>65535?new ar(this.i,1):new rr(this.i,1));let n=new kt(t,e);return n.matrixAutoUpdate=!1,M0(n)}};function CM(i,e){let t=new fl;for(let n of i.boxes){let s;n.mat==="core"?s=[Ua.plastered_stone_wall,.3,3,.55]:n.mat==="roof"?s=[Ua.coast_sand_rocks_02,.1,3,1]:n.mat==="brick"?s=[Ua.medieval_blocks_05,.5,2.6,1]:s=[n.stone,.7,qr[n.stone].scale,1],t.box(n.cx,n.cy,n.cz,n.sx,n.sy,n.sz,n.rot,s)}for(let n of i.arches){let s=[n.stone,.2,qr[n.stone].scale,1],r=n.w/2,a=28,o=n.top-1.2-n.spring,c=l=>n.spring+o*Math.sqrt(Math.max(0,1-l/r*(l/r)));for(let l of[-1,1]){let h=n.z+l*n.depth/2;for(let u=0;u<a;u++){let f=-r+n.w*u/a,d=-r+n.w*(u+1)/a,m=[[n.x+f,c(f),h],[n.x+d,c(d),h],[n.x+d,n.top,h],[n.x+f,n.top,h]];l<0&&m.reverse(),t.quad(...m,[0,0,l],s)}}for(let l=0;l<a;l++){let h=-r+n.w*l/a,u=-r+n.w*(l+1)/a,f=c(h),d=c(u),m=d-f,x=-(u-h),g=Math.hypot(m,x);t.quad([n.x+h,f,n.z+n.depth/2],[n.x+h,f,n.z-n.depth/2],[n.x+u,d,n.z-n.depth/2],[n.x+u,d,n.z+n.depth/2],[m/g,x/g,0],s)}}for(let n of i.islets){let a=[Ua.brown_mud_leaves_01,n.seed%97/97,2.6,1],o=n.r*1.25,c=(l,h)=>{let u=l/9,f=h/28*6.2832,d=o*u*(.86+.28*Fa(Math.cos(f)*2+n.seed,Math.sin(f)*2+n.seed*.7)),m=n.x+Math.cos(f)*d,x=n.z+Math.sin(f)*d,g=n.h*(1-u*u*1.9)+.35*(g0(m*.35,x*.35,3)-.5)*(1-u)-(u>.75?(u-.75)*6:0);return[m,g,x]};for(let l=0;l<9;l++)for(let h=0;h<28;h++){let u=c(l,h),f=c(l+1,h),d=c(l+1,h+1),m=c(l,h+1),x=[f[0]-u[0],f[1]-u[1],f[2]-u[2]],g=[m[0]-u[0],m[1]-u[1],m[2]-u[2]],p=[g[1]*x[2]-g[2]*x[1],g[2]*x[0]-g[0]*x[2],g[0]*x[1]-g[1]*x[0]];l===0&&(p=[0,1,0]);let b=Math.hypot(...p)||1;p=p.map(y=>y/b),t.quad(u,m,d,f,p,a)}}return t.mesh(e)}function PM(i,e){let t=new fl,n=new fl;for(let a of i.pillars){let o=a.far?n:t,c=a.far?14:30,l=a.far?12:30,h=[a.seed%2?Ua.cliff_side:Ua.rock_face_03,a.seed%89/89,a.far?15:7.5,a.far?.9:.8],u=cl(a.seed),f=u()*9,d=[(u()-.5)*.12,(u()-.5)*.12],m=.25+u()*.3,x=.1+u()*.25,g=(_,S)=>{let T=_/l,v=S/c*6.2832,w=-3+(a.h+3)*T,F=(1-m*T)*(1+x*Math.sin(T*5+f))*(T>.86?Math.sqrt(Math.max(0,1-((T-.86)/.14)**2))*.9+.1:1)*(1+.5*Math.exp(-T*14)),P=.2*(g0(Math.cos(v)*2.2+a.seed,Math.sin(v)*2.2+T*1.2,4)-.5)*2+.07*(Fa(v*7+a.seed,w*.05)-.5)+.1*(Fa(v*1.3+4,w*.11+a.seed)-.5),O=a.r*F*(1+P);return[a.x+Math.cos(v)*O+d[0]*w,w,a.z+Math.sin(v)*O+d[1]*w]},p=[];for(let _=0;_<=l;_++){let S=[];for(let T=0;T<c;T++)S.push(g(_,T));p.push(S)}let b=(_,S)=>{let T=p[Math.max(0,_-1)][S],v=p[Math.min(l,_+1)][S],w=p[_][(S+c-1)%c],F=p[_][(S+1)%c],P=[v[0]-T[0],v[1]-T[1],v[2]-T[2]],O=[F[0]-w[0],F[1]-w[1],F[2]-w[2]],k=[P[1]*O[2]-P[2]*O[1],P[2]*O[0]-P[0]*O[2],P[0]*O[1]-P[1]*O[0]],Y=Math.hypot(...k)||1;return[k[0]/Y,k[1]/Y,k[2]/Y]},y=o.p.length/3;for(let _=0;_<=l;_++)for(let S=0;S<c;S++)o.p.push(...p[_][S]),o.n.push(...b(_,S)),o.a.push(...h);for(let _=0;_<l;_++)for(let S=0;S<c;S++){let T=y+_*c+S,v=y+_*c+(S+1)%c,w=T+c,F=v+c;o.i.push(T,w,v,v,w,F)}}let s=t.mesh(e),r=n.mesh(e);return r.layers.disable(Cg),[s,r]}var y0=class{constructor(e){this.group=e,this.kinds={}}async load(e){let t={};for(let n of e.trees)(t[n.kind]||(t[n.kind]=[])).push(n);await Promise.all(Object.entries(t).map(async([n,s])=>{let[r,a]=await Promise.all([La(n),La(n+"_lod1")]),o=s.length,c=new Float32Array(o*16),l=new $e,h=new sn,u=new Vi;s.forEach((d,m)=>{u.set(d.tilt,d.rot,d.tilt*.6),h.setFromEuler(u),l.compose(new U(d.x,d.y,d.z),h,new U(d.s,d.s*(.92+m%5*.04),d.s)),l.toArray(c,m*16)});let f=d=>{let m=[];return d.updateMatrixWorld(!0),d.traverse(x=>{if(!x.isMesh)return;let g=x.geometry.clone();for(let _ of["position","normal"]){let S=g.getAttribute(_);if(S&&!(S.array instanceof Float32Array)){let T=new Float32Array(S.count*3);for(let v=0;v<S.count;v++)T[v*3]=S.getX(v),T[v*3+1]=S.getY(v),T[v*3+2]=S.getZ(v);g.setAttribute(_,new zt(T,3))}}g.applyMatrix4(x.matrixWorld);let p=x.material,b=/lea/.test(p.name);p.side=Dn,b&&(p.alphaTest=.42,p.transparent=!1,p.userData.translucent=.9,p.alphaToCoverage=!0,p.roughness=.75,p.metalness=0),p.map&&(p.map.anisotropy=4),b&&n==="jacaranda_tree"&&p.color.setRGB(1.25,.62,1.7),Na(p,{key:"tree"+(b?"L":"B"),vertexPre:b?IM:DM});let y=new fs(g,p,o);y.frustumCulled=!1,y.count=0,y.matrixAutoUpdate=!1,M0(y),this.group.add(y),m.push(y)}),m};this.kinds[n]={list:s,mats:c,lod:[f(r),f(a)]}}))}_fill(e){for(let t of Object.values(this.kinds)){let n=[0,0];t.list.forEach((s,r)=>{let a=e(s);if(a<0)return;let o=n[a]++;for(let c of t.lod[a])c.instanceMatrix.array.set(t.mats.subarray(r*16,r*16+16),o*16)});for(let s=0;s<2;s++)for(let r of t.lod[s])r.count=n[s],r.instanceMatrix.needsUpdate=!0}}update(e,t=1,n=null){let s=(Zt?14:24)*t,r=Zt?200:300,a=this._s||(this._s=new In);this._fill(o=>{let c=Math.hypot(o.x-e.x,o.z-e.z);if(c>r)return-1;if(n){a.center.set(o.x,o.y+5*o.s,o.z),a.radius=9*o.s;let l=!1;for(let h of n)if(h.intersectsSphere(a)){l=!0;break}if(!l)return-1}return c/(o.hero?3:1)<s?0:1})}setAll(e){this._fill(()=>e)}},IM=`
  { float ph = 0.0;
    #ifdef USE_INSTANCING
      ph = instanceMatrix[3].x * 0.37 + instanceMatrix[3].z * 0.23;
    #endif
    float g = 0.6 + 0.4 * sin(slTime * 0.31 + ph);
    transformed.x += (sin(slTime * 0.9 + ph + position.y * 0.7) * 0.035 + sin(slTime * 3.1 + position.x * 5.0 + position.z * 4.0 + ph) * 0.012) * g * max(position.y, 0.0) * 0.5;
    transformed.z += (cos(slTime * 0.7 + ph * 1.3 + position.y * 0.6) * 0.03 + sin(slTime * 2.7 + position.z * 6.0 + ph) * 0.012) * g * max(position.y, 0.0) * 0.5;
    transformed.y += sin(slTime * 2.3 + position.x * 4.0 + position.z * 3.0 + ph) * 0.008 * g; }
`,DM=`
  { float ph = 0.0;
    #ifdef USE_INSTANCING
      ph = instanceMatrix[3].x * 0.37 + instanceMatrix[3].z * 0.23;
    #endif
    float g = 0.6 + 0.4 * sin(slTime * 0.31 + ph);
    transformed.x += sin(slTime * 0.9 + ph + position.y * 0.7) * 0.035 * g * max(position.y, 0.0) * 0.5;
    transformed.z += cos(slTime * 0.7 + ph * 1.3 + position.y * 0.6) * 0.03 * g * max(position.y, 0.0) * 0.5; }
`,LM=-1.965;function FM(){let i=Us(Zt?"sky_s.webp":"sky.webp",{srgb:!0,repeat:!1,aniso:1});i.wrapS=qn,i.minFilter=Bt,i.generateMipmaps=!1;let e=new on({uniforms:{tSky:{value:i},uRot:{value:LM},uGain:{value:1},uSun:{value:Xr.clone()}},side:ti,depthWrite:!1,depthTest:!0,vertexShader:"varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = p.xyww; }",fragmentShader:`uniform sampler2D tSky; uniform float uRot; uniform float uGain; uniform vec3 uSun; varying vec3 vD;
      void main(){ vec3 d = normalize(vD); float lon = atan(d.x, -d.z) - uRot; float lat = asin(clamp(d.y, -1.0, 1.0));
        float v = 0.5 - lat / 3.14159265; vec2 uv = vec2(fract(lon / 6.2831853 + 0.5), 1.0 - clamp(v / (1664.0 / 3072.0), 0.0, 1.0));
        vec3 c = texture2D(tSky, uv).rgb;                       // sRGB-decoded by the sampler
        c = c / max(vec3(0.06), 1.0 - 0.93 * c);                // undo the display curve: bright cloud regains its range
        float haze = smoothstep(0.16, -0.02, d.y); c = mix(c, vec3(2.3, 2.5, 2.6), haze * 0.7);
        float sd = max(dot(d, uSun), 0.0); c += vec3(1.0, 0.85, 0.6) * (pow(sd, 900.0) * 60.0 + pow(sd, 24.0) * 0.9);
        gl_FragColor = vec4(c * uGain, 1.0); }`}),t=new kt(new Rs(1,48,24),e);return t.frustumCulled=!1,t.renderOrder=-10,t.matrixAutoUpdate=!1,t}async function Pg(i,e,t,n=()=>{}){let s=Zt?"_s":"",[r,a]=await Promise.all([fetch(mr+"world/pieces.json").then(p=>p.json()),ol("world/pieces.bin")]),o=Us("world/atlas_n"+s+".webp",{repeat:!1,aniso:8}),c=Us("world/atlas_m"+s+".webp",{repeat:!1,aniso:4}),l=v0(t,{facade:!0,atlasN:o,atlasM:c}),h=v0(t,{}),u=new un;u.name="city",i.add(u);let f=new _0(u,e,r,a,l);n(.3),u.add(CM(e,h));let[d,m]=PM(e,h);u.add(d,m),n(.5);let x=new y0(u);await x.load(e),n(.9);let g=FM();return i.add(g),{facades:f,trees:x,sky:g,group:u,facadeMat:l,stoneMat:h}}function NM(){let e=new Float32Array(262144),t=(()=>{let a=7;return()=>(a=a*16807%2147483647)/2147483647})();for(let a=0;a<90;a++){let o=3+Math.floor(t()*t()*60),c=t()*6.283,l=Math.round(Math.cos(c)*o),h=Math.round(Math.sin(c)*o),u=t()*6.283,f=1/Math.pow(Math.hypot(l,h)+1,1.15);for(let d=0;d<512;d++)for(let m=0;m<512;m++){let x=(l*m+h*d)/512*6.2831853+u,g=Math.sin(x);e[d*512+m]+=f*(g+.35*Math.sin(2*x+1.2))}}let n=new Uint8Array(512*512*4),s=0;for(let a=0;a<512*512;a++)s=Math.max(s,Math.abs(e[a]));for(let a=0;a<512;a++)for(let o=0;o<512;o++){let c=(e[a*512+(o+1)%512]-e[a*512+(o+512-1)%512])/s*14,l=(e[(a+1)%512*512+o]-e[(a+512-1)%512*512+o])/s*14,h=(a*512+o)*4;n[h]=Math.max(0,Math.min(255,128+c*127)),n[h+1]=Math.max(0,Math.min(255,128+l*127)),n[h+2]=128+e[a*512+o]/s*127,n[h+3]=255}let r=new hs(n,512,512,bn);return r.wrapS=r.wrapT=qn,r.minFilter=kn,r.magFilter=Bt,r.generateMipmaps=!0,r.anisotropy=8,r.needsUpdate=!0,r}var ku=class{constructor(e,t,n){this.r=e;let s=Zt?256:512;this.simSize=s,this.window=64;let r={type:hi,format:bn,minFilter:Bt,magFilter:Bt,depthBuffer:!1,wrapS:Wn,wrapT:Wn};this.simA=new rn(s,s,r),this.simB=new rn(s,s,r),this.center=new ut(0,0),this.prevBoat=new Pt(0,0,0,0),this.simMat=new on({depthTest:!1,depthWrite:!1,uniforms:{tPrev:{value:null},uShift:{value:new ut},uTexel:{value:1/s},uBoat:{value:new Pt},uBoatPrev:{value:new Pt},uWin:{value:this.window},uCenter:{value:this.center},uDrop:{value:new Pt(0,0,0,0)},uHull:{value:new ut(3.6,1.05)}},vertexShader:"varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",fragmentShader:`precision highp float; varying vec2 vUv; uniform sampler2D tPrev; uniform vec2 uShift; uniform float uTexel; uniform vec4 uBoat; uniform vec4 uBoatPrev; uniform float uWin; uniform vec2 uCenter; uniform vec4 uDrop; uniform vec2 uHull;
        float hull(vec2 p, vec4 b){ vec2 d = p - b.xy; float c = cos(b.z), s = sin(b.z); vec2 l = vec2(d.x * c - d.y * s, d.x * s + d.y * c);   // l.y along the keel
          float e = length(vec2(l.x / uHull.y, l.y / uHull.x)); return smoothstep(1.0, 0.55, e); }
        void main(){ vec2 uv = vUv + uShift; vec4 c = texture2D(tPrev, uv);
          float hl = texture2D(tPrev, uv - vec2(uTexel, 0.0)).r, hr = texture2D(tPrev, uv + vec2(uTexel, 0.0)).r, hd = texture2D(tPrev, uv - vec2(0.0, uTexel)).r, hu = texture2D(tPrev, uv + vec2(0.0, uTexel)).r;
          float h = c.r, v = c.g; v += (hl + hr + hd + hu - 4.0 * h) * 0.045; v *= 0.9965; h += v; h *= 0.9985;
          vec2 wp = uCenter + (vUv - 0.5) * uWin;
          float a = hull(wp, uBoat), b = hull(wp, uBoatPrev); float src = (b - a) * 0.11; h += src;
          float dd = length(wp - uDrop.xy); h -= uDrop.z * exp(-dd * dd / max(uDrop.w * uDrop.w, 1e-4));
          float foam = max(c.b * 0.988 - 0.0006, 0.0); foam = max(foam, min(1.0, abs(src) * 28.0 * uBoat.w) ); foam = max(foam, smoothstep(0.02, 0.06, abs(v)) * 0.5 * uBoat.w);
          vec2 e = min(vUv, 1.0 - vUv); float edge = smoothstep(0.0, 0.05, min(e.x, e.y)); h *= edge; v *= edge;
          if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) { h = 0.0; v = 0.0; foam = 0.0; }
          gl_FragColor = vec4(h, v, foam, 1.0); }`}),this.quad=new kt(new As(2,2),this.simMat),this.quad.frustumCulled=!1,this.qscene=new $i,this.qscene.add(this.quad),this.qcam=new wi(-1,1,1,-1,0,1);let a=256,o=new Uint8Array(a*a);this.shelterRect=new Pt(n.x0,n.z0,n.x1-n.x0,n.z1-n.z0);for(let l=0;l<a;l++)for(let h=0;h<a;h++){let u=n.x0+(h+.5)/a*(n.x1-n.x0),f=n.z0+(l+.5)/a*(n.z1-n.z0);o[l*a+h]=Math.max(0,Math.min(255,t.dist(u,f)/8*255))}let c=new hs(o,a,a,jo);c.minFilter=c.magFilter=Bt,c.needsUpdate=!0,this.reflScale=Zt?.4:.6,this.refl=new rn(4,4,{type:hi,minFilter:kn,magFilter:Bt,depthBuffer:!0,samples:0,generateMipmaps:!0}),this.vcam=new Pn,this.reflMat=new $e,this.mat=new on({transparent:!1,depthWrite:!0,uniforms:{...fn,tRefl:{value:this.refl.texture},tRefr:{value:null},tNrm:{value:NM()},tWake:{value:null},tShelter:{value:c},uShelterRect:{value:this.shelterRect},uReflMat:{value:this.reflMat},uRes:{value:new ut(1,1)},uWakeC:{value:this.center},uWakeWin:{value:this.window},uWakeTexel:{value:1/s},uWindV:{value:new U(0,-1,3)},uNear:{value:.15},uFar:{value:6e3},uCalm:{value:1}},vertexShader:"varying vec3 vW; varying float vVZ; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vec4 v = viewMatrix * w; vVZ = -v.z; gl_Position = projectionMatrix * v; }",fragmentShader:`precision highp float; precision highp sampler3D;
        ${ul}
        uniform sampler2D tRefl; uniform sampler2D tRefr; uniform sampler2D tNrm; uniform sampler2D tWake; uniform sampler2D tShelter; uniform vec4 uShelterRect;
        uniform mat4 uReflMat; uniform vec2 uRes; uniform vec2 uWakeC; uniform float uWakeWin; uniform float uWakeTexel; uniform vec3 uWindV; uniform float uCalm;
        varying vec3 vW; varying float vVZ;
        void main(){
          vec2 p = vW.xz; vec3 V = cameraPosition - vW; float dist = length(V); V /= dist;
          vec2 wd = uWindV.xy; float ws = uWindV.z; float t = slTime;
          float shelter = texture2D(tShelter, (p - uShelterRect.xy) / uShelterRect.zw).r;
          float gust = texture2D(slNoise, p / 110.0 - wd * t * 0.012).r * 0.7 + texture2D(slNoise, p / 37.0 - wd * t * 0.03).g * 0.5;
          float amp = uCalm * (0.10 + 0.9 * smoothstep(0.08, 0.9, shelter)) * (0.25 + 1.5 * smoothstep(0.35, 0.8, gust)) * (0.5 + 0.18 * ws) * 0.5;
          vec2 n = (texture2D(tNrm, p / 13.0 + wd * t * 0.021).xy - 0.5) * 0.9 + (texture2D(tNrm, p.yx / 5.1 - wd.yx * t * 0.034 + 0.3).xy - 0.5) * 0.8 + (texture2D(tNrm, p / 1.9 + wd * t * 0.07 + 0.7).xy - 0.5) * 0.55;
          n *= amp / (1.0 + dist * 0.012);
          // slow swell that is always there, even in dead calm
          n += (texture2D(tNrm, p / 41.0 + vec2(t * 0.006, -t * 0.004)).xy - 0.5) * 0.05;
          vec2 wuv = (p - uWakeC) / uWakeWin + 0.5; float foam = 0.0;
          if (wuv.x > 0.0 && wuv.y > 0.0 && wuv.x < 1.0 && wuv.y < 1.0) { float hl = texture2D(tWake, wuv - vec2(uWakeTexel, 0.0)).r, hr = texture2D(tWake, wuv + vec2(uWakeTexel, 0.0)).r, hd = texture2D(tWake, wuv - vec2(0.0, uWakeTexel)).r, hu = texture2D(tWake, wuv + vec2(0.0, uWakeTexel)).r;
            n += vec2(hr - hl, hu - hd) * 5.5; foam = texture2D(tWake, wuv).b; }
          vec3 N = normalize(vec3(-n.x, 1.0, -n.y));
          float ndv = max(dot(N, V), 0.02); float F = 0.02 + 0.98 * pow(1.0 - ndv, 5.0);
          vec2 suv = gl_FragCoord.xy / uRes;
          // reflection: project through the mirrored camera, pushed by the ripple
          vec4 rc = uReflMat * vec4(vW, 1.0); vec2 ruv = rc.xy / rc.w + n * vec2(0.02, 0.05) / (1.0 + dist * 0.01);
          vec3 refl = texture2D(tRefl, clamp(ruv, 0.002, 0.998), 0.6 + 2.2 * min(1.0, amp * 1.6)).rgb;
          { float rd = mix(25.0, 140.0, smoothstep(0.2, 0.9, shelter)); float fa = 1.0 - exp(-rd * 0.0022); refl = mix(refl, slSunCol * 0.05 + slAmbSky * 0.15, fa); }
          // refraction with depth absorption
          vec2 off = N.xz * 0.045 / (1.0 + dist * 0.05);
          vec4 rf = texture2D(tRefr, suv + off); if (rf.a < vVZ) rf = texture2D(tRefr, suv);
          float thick = max(rf.a - vVZ, 0.0); float pathLen = thick * (1.0 + 0.4 * (1.0 - ndv));
          vec3 trans = exp(-pathLen * vec3(1.5, 0.62, 1.0));
          float sv = slShadow(vW, vec3(0.0, 1.0, 0.0));
          vec4 pr = slProbe(vW + vec3(0.0, 0.6, 0.0), vec3(0.0, 1.0, 0.0));
          vec3 body = vec3(0.010, 0.042, 0.024) * (pr.rgb + slSunCol * sv * slSunDir.y * 0.34) * 0.3183;
          vec3 under = rf.rgb * trans + body * (1.0 - trans);
          // sun glitter
          vec3 H = normalize(V + slSunDir); float ndh = max(dot(N, H), 0.0); float rough = 0.045 + 0.05 * amp; float a2 = rough * rough; float d = ndh * ndh * (a2 - 1.0) + 1.0;
          vec3 spec = slSunCol * sv * (a2 / (3.14159 * d * d)) * 0.02 * max(dot(N, slSunDir), 0.0) * 0.25;
          vec3 col = mix(under, refl * mix(0.35, 1.0, pr.a * 0.5 + 0.5), F) + spec;
          col = mix(col, (pr.rgb + slSunCol * sv * slSunDir.y) * 0.3183 * vec3(0.82, 0.86, 0.84), clamp(foam * 0.55, 0.0, 0.6));
          col = mix(rf.rgb, col, smoothstep(0.0, 0.05, thick));       // soft shoreline instead of a hard cut
          gl_FragColor = vec4(col, 1.0); }`}),this.mesh=new kt(new As(9e3,9e3,1,1).rotateX(-Math.PI/2),this.mat),this.mesh.frustumCulled=!1,this.mesh.matrixAutoUpdate=!1,this.scene=new $i,this.scene.add(this.mesh),this._drop=null}setSize(e,t){this.refl.setSize(Math.max(4,Math.round(e*this.reflScale)),Math.max(4,Math.round(t*this.reflScale))),this.mat.uniforms.uRes.value.set(e,t)}drop(e,t,n=.03,s=.4){this._drop=[e,t,n,s]}step(e){let t=this.r,n=this.window/this.simSize,s=Math.round(e.x/n)*n,r=Math.round(e.z/n)*n,a=this.simMat.uniforms;a.uShift.value.set((s-this.center.x)/this.window,(r-this.center.y)/this.window),this.center.set(s,r),a.uBoatPrev.value.copy(this.prevBoat),a.uBoat.value.set(e.x,e.z,e.heading,Math.min(1,Math.abs(e.speed)/1.6)),this.prevBoat.copy(a.uBoat.value),this._drop?(a.uDrop.value.set(...this._drop),this._drop=null):a.uDrop.value.z=0,a.tPrev.value=this.simA.texture;let o=t.getRenderTarget();t.setRenderTarget(this.simB),t.render(this.qscene,this.qcam),t.setRenderTarget(o);let c=this.simA;this.simA=this.simB,this.simB=c,this.mat.uniforms.tWake.value=this.simA.texture}renderReflection(e,t){let n=this.vcam,s=this.r,r=t.getWorldPosition(new U),a=t.getWorldDirection(new U),o=new U(0,1,0).applyQuaternion(t.getWorldQuaternion(new sn));n.position.set(r.x,-r.y,r.z),n.up.set(o.x,-o.y,o.z),n.lookAt(r.x+a.x,-r.y-a.y,r.z+a.z),n.fov=t.fov,n.aspect=t.aspect,n.near=t.near,n.far=t.far,n.updateProjectionMatrix(),n.updateMatrixWorld(),n.matrixWorldInverse.copy(n.matrixWorld).invert(),this.reflMat.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(n.projectionMatrix).multiply(n.matrixWorldInverse);let c=new Gi(new U(0,1,0),.04).applyMatrix4(n.matrixWorldInverse),l=new Pt(c.normal.x,c.normal.y,c.normal.z,c.constant),h=n.projectionMatrix,u=new Pt;u.x=(Math.sign(l.x)+h.elements[8])/h.elements[0],u.y=(Math.sign(l.y)+h.elements[9])/h.elements[5],u.z=-1,u.w=(1+h.elements[10])/h.elements[14],l.multiplyScalar(2/l.dot(u)),h.elements[2]=l.x,h.elements[6]=l.y,h.elements[10]=l.z+1,h.elements[14]=l.w;let f=s.getRenderTarget();s.setRenderTarget(this.refl),s.clear(),s.render(e,n),s.setRenderTarget(f)}};var jr="varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",Ig="uniform float uNear; uniform float uFar; float linDepth(float d){ float z = d * 2.0 - 1.0; return 2.0 * uNear * uFar / (uFar + uNear - z * (uFar - uNear)); }",zu=class{constructor(e){this.r=e,this.quality=Zt?0:1,this.cam=new wi(-1,1,1,-1,0,1),this.scene=new $i,this.quad=new kt(new As(2,2),null),this.quad.frustumCulled=!1,this.scene.add(this.quad);let t={type:hi,format:bn,minFilter:Bt,magFilter:Bt,depthBuffer:!1};this.main=new rn(4,4,{...t,depthBuffer:!0,samples:Zt?2:4}),this.main.depthTexture=new Pi(4,4,Ei),this.refr=new rn(4,4,t),this.fog=new rn(4,4,t),this.comp=new rn(4,4,t),this.bloom=[];for(let s=0;s<6;s++)this.bloom.push(new rn(4,4,t));this.lum=new rn(64,64,{...t,minFilter:kn,generateMipmaps:!0}),this.expA=new rn(1,1,{...t,minFilter:nn,magFilter:nn}),this.expB=this.expA.clone();let n={uNear:{value:.15},uFar:{value:6e3}};this.camU=n,this.mCopy=new on({depthTest:!1,depthWrite:!1,uniforms:{tC:{value:null},tD:{value:null},...n},vertexShader:jr,fragmentShader:`precision highp float; varying vec2 vUv; uniform sampler2D tC; uniform highp sampler2D tD; ${Ig} void main(){ gl_FragColor = vec4(texture2D(tC, vUv).rgb, linDepth(texture2D(tD, vUv).r)); }`}),this.mFog=new on({depthTest:!1,depthWrite:!1,uniforms:{...fn,...n,tD:{value:null},uInvVP:{value:new $e},uCam:{value:new U},uSteps:{value:Zt?14:28},uFrame:{value:0},uDensity:{value:1},uShafts:{value:1}},vertexShader:jr,fragmentShader:`precision highp float; precision highp sampler3D; varying vec2 vUv;
        ${ul} ${Ig}
        uniform highp sampler2D tD; uniform mat4 uInvVP; uniform vec3 uCam; uniform float uSteps; uniform float uFrame; uniform float uDensity; uniform float uShafts;
        float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
        float dens(vec3 p){ // thin haze everywhere, river mist near the water, heavy mist in the outer lagoon
          float h = max(p.y, 0.0); float base = 0.0010 * exp(-h / 60.0);
          float low = 0.0030 * exp(-h / 4.0);
          float lag = smoothstep(-90.0, -260.0, p.z) * 0.0035 * exp(-h / 30.0);
          float far = smoothstep(160.0, 520.0, length(p.xz - vec2(0.0, -40.0))) * 0.0022 * exp(-h / 90.0);
          float n = texture2D(slNoise, p.xz / 160.0 + vec2(slTime * 0.004, 0.0)).r;
          return (base + (low + lag) * (0.45 + 1.1 * n) + far) * uDensity; }
        void main(){
          float d = texture2D(tD, vUv).r; vec4 h = uInvVP * vec4(vUv * 2.0 - 1.0, 1.0, 1.0); vec3 dir = normalize(h.xyz / h.w - uCam);
          float tmax = d >= 1.0 ? 1400.0 : length((uInvVP * vec4(vUv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0)).xyz / (uInvVP * vec4(vUv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0)).w - uCam);
          float cs = dot(dir, slSunDir); float g = 0.72; float phase = (1.0 - g * g) / (12.566 * pow(1.0 + g * g - 2.0 * g * cs, 1.5)) + 0.035;
          vec3 sky = mix(slAmbSky, vec3(dot(slAmbSky, vec3(0.333))) * vec3(1.12, 1.0, 0.8), 0.75) * 0.15;
          // near field: jittered march against the sun shadow map
          float tN = min(tmax, 260.0); float j = ign(gl_FragCoord.xy + uFrame * 5.588); float n = uSteps; vec3 acc = vec3(0.0); float T = 1.0; float tp = 0.0;
          for (float i = 0.0; i < 40.0; i++) { if (i >= n) break; float f1 = (i + 1.0) / n; float t1 = tN * f1 * f1; float dt = t1 - tp; float t = tp + dt * j; tp = t1;
            vec3 p = uCam + dir * t; float s = dens(p); float vis = slFarShadow(p);
            vec3 L = slSunCol * phase * mix(1.0, vis, uShafts) + sky; float a = 1.0 - exp(-s * dt); acc += T * a * L; T *= 1.0 - a; }
          // far field: analytic
          if (tmax > tN) { float tm = (tN + tmax) * 0.5; vec3 p = uCam + dir * tm; float a = 1.0 - exp(-dens(p) * (tmax - tN)); acc += T * a * (slSunCol * phase + sky); T *= 1.0 - a; }
          gl_FragColor = vec4(acc, T); }`}),this.mComp=new on({depthTest:!1,depthWrite:!1,uniforms:{tC:{value:null},tF:{value:null},uTexel:{value:new ut}},vertexShader:jr,fragmentShader:`precision highp float; varying vec2 vUv; uniform sampler2D tC; uniform sampler2D tF; uniform vec2 uTexel;
        void main(){ vec4 f = texture2D(tF, vUv) * 0.25; for (int i = 0; i < 4; i++) { vec2 o = vec2(i < 2 ? -1.0 : 1.0, mod(float(i), 2.0) < 0.5 ? -1.0 : 1.0) * uTexel * 1.5; f += texture2D(tF, vUv + o) * 0.1875; }
          vec3 c = texture2D(tC, vUv).rgb; gl_FragColor = vec4(min(c * f.a + f.rgb, vec3(120.0)), 1.0); }`}),this.mDown=new on({depthTest:!1,depthWrite:!1,uniforms:{tC:{value:null},uTexel:{value:new ut},uThresh:{value:0},tExp:{value:null}},vertexShader:jr,fragmentShader:`precision highp float; varying vec2 vUv; uniform sampler2D tC; uniform vec2 uTexel; uniform float uThresh; uniform sampler2D tExp;
        void main(){ vec3 c = texture2D(tC, vUv).rgb * 0.25; for (int i = 0; i < 4; i++) { vec2 o = vec2(i < 2 ? -1.0 : 1.0, mod(float(i), 2.0) < 0.5 ? -1.0 : 1.0); c += texture2D(tC, vUv + o * uTexel).rgb * 0.125 + texture2D(tC, vUv + o * uTexel * vec2(2.0, 0.0)).rgb * 0.03125 + texture2D(tC, vUv + o * uTexel * vec2(0.0, 2.0)).rgb * 0.03125; }
          if (uThresh > 0.0) { float e = texture2D(tExp, vec2(0.5)).r; vec3 x = c * e; float l = max(x.r, max(x.g, x.b)); c *= smoothstep(uThresh, uThresh * 3.0, l); c = min(c, vec3(30.0 / max(e, 1e-3))); }
          gl_FragColor = vec4(c, 1.0); }`}),this.mUp=new on({depthTest:!1,depthWrite:!1,blending:Hr,transparent:!0,uniforms:{tC:{value:null},uTexel:{value:new ut},uGain:{value:1}},vertexShader:jr,fragmentShader:`precision highp float; varying vec2 vUv; uniform sampler2D tC; uniform vec2 uTexel; uniform float uGain;
        void main(){ vec3 c = texture2D(tC, vUv).rgb * 4.0; c += (texture2D(tC, vUv + vec2(uTexel.x, 0.0)).rgb + texture2D(tC, vUv - vec2(uTexel.x, 0.0)).rgb + texture2D(tC, vUv + vec2(0.0, uTexel.y)).rgb + texture2D(tC, vUv - vec2(0.0, uTexel.y)).rgb) * 2.0;
          c += texture2D(tC, vUv + uTexel).rgb + texture2D(tC, vUv - uTexel).rgb + texture2D(tC, vUv + uTexel * vec2(1.0, -1.0)).rgb + texture2D(tC, vUv + uTexel * vec2(-1.0, 1.0)).rgb; gl_FragColor = vec4(c / 16.0 * uGain, 1.0); }`}),this.mLum=new on({depthTest:!1,depthWrite:!1,uniforms:{tC:{value:null}},vertexShader:jr,fragmentShader:"precision highp float; varying vec2 vUv; uniform sampler2D tC; void main(){ vec3 c = texture2D(tC, vUv).rgb; float w = 1.0 - 0.6 * length(vUv - 0.5); gl_FragColor = vec4(log(max(dot(c, vec3(0.2126, 0.7152, 0.0722)), 1e-4)) , w, 0.0, 1.0); }"}),this.mExp=new on({depthTest:!1,depthWrite:!1,uniforms:{tL:{value:this.lum.texture},tPrev:{value:null},uDt:{value:.016},uBias:{value:1},uSnap:{value:1}},vertexShader:jr,fragmentShader:`precision highp float; varying vec2 vUv; uniform sampler2D tL; uniform sampler2D tPrev; uniform float uDt; uniform float uBias; uniform float uSnap;
        void main(){ float avg = exp(textureLod(tL, vec2(0.5), 6.0).r); float target = 0.19 / pow(avg, 0.66) * uBias; target = clamp(target, 0.06, 4.0); float prev = texture2D(tPrev, vec2(0.5)).r;
          float rate = target < prev ? 2.6 : 0.9; float e = mix(prev, target, clamp(1.0 - exp(-uDt * rate), 0.0, 1.0)); if (uSnap > 0.5 || !(prev > 0.0)) e = target; gl_FragColor = vec4(e, e, e, 1.0); }`}),this.mFinal=new on({depthTest:!1,depthWrite:!1,uniforms:{tC:{value:null},tB:{value:null},tExp:{value:null},uTime:{value:0},uRes:{value:new ut},uBloom:{value:.085},uLens:{value:1},uSunUv:{value:new U},uFade:{value:1}},vertexShader:jr,fragmentShader:`precision highp float; varying vec2 vUv; uniform sampler2D tC; uniform sampler2D tB; uniform sampler2D tExp; uniform float uTime; uniform vec2 uRes; uniform float uBloom; uniform float uLens; uniform vec3 uSunUv; uniform float uFade;
        vec3 film(vec3 x){ return clamp(x * (2.51 * x + 0.03) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
        void main(){ vec2 c = vUv - 0.5; float r2 = dot(c, c); vec2 uv = 0.5 + c * (1.0 + 0.045 * uLens * r2 - 0.012 * uLens);
          float fr = 0.0035 * uLens * smoothstep(0.08, 0.5, r2);
          vec3 col = vec3(texture2D(tC, uv + c * fr).r, texture2D(tC, uv).g, texture2D(tC, uv - c * fr).b);
          vec3 bl = texture2D(tB, uv).rgb; col = mix(col, bl, uBloom) + bl * uBloom * 0.5;
          // veiling glare toward the sun when it is in or near the frame
          float asp = uRes.x / uRes.y; vec2 sd = (vUv - uSunUv.xy) * vec2(asp, 1.0); float sr = dot(sd, sd);
          col += vec3(1.0, 0.82, 0.58) * uSunUv.z * (0.05 / (1.0 + 9.0 * sr) + 0.012 / (0.02 + 60.0 * sr)) * dot(bl, vec3(0.33));
          float e = texture2D(tExp, vec2(0.5)).r; col *= e;
          col *= 1.0 - 0.55 * uLens * smoothstep(0.12, 0.72, r2);
          float l = dot(col, vec3(0.2126, 0.7152, 0.0722)); float toe = 1.0 - smoothstep(0.02, 0.42, l);
          col *= mix(vec3(1.0), vec3(0.90, 1.0, 0.97), toe * 0.6);            // cool, slightly teal shade; sunlight stays warm
          col = film(col * 1.05); col = pow(col, vec3(1.0 / 2.2));
          float lum = dot(col, vec3(0.3, 0.59, 0.11)); col = mix(vec3(lum), col, 1.10);
          float gr = fract(sin(dot(gl_FragCoord.xy + fract(uTime) * 91.7, vec2(12.9898, 78.233))) * 43758.5453) - 0.5; col += gr * 0.028 * (1.0 - lum * 0.8);
          gl_FragColor = vec4(col * uFade, 1.0); }`}),this.frame=0,this.snap=3}setSize(e,t){this.w=e,this.h=t,this.main.setSize(e,t);let n=Math.max(2,e>>1),s=Math.max(2,t>>1);this.refr.setSize(n,s),this.fog.setSize(n,s),this.comp.setSize(e,t);let r=n,a=s;for(let o of this.bloom)o.setSize(Math.max(2,r),Math.max(2,a)),r>>=1,a>>=1;this.mFinal.uniforms.uRes.value.set(e,t)}pass(e,t){this.quad.material=e,this.r.setRenderTarget(t),this.r.render(this.scene,this.cam)}copyRefraction(e){this.camU.uNear.value=e.near,this.camU.uFar.value=e.far;let t=this.mCopy.uniforms;t.tC.value=this.main.texture,t.tD.value=this.main.depthTexture,this.pass(this.mCopy,this.refr)}finish(e,t,n,s){let r=this.r,a=this.mFog.uniforms;this.frame++,a.tD.value=this.main.depthTexture,a.uInvVP.value.multiplyMatrices(e.matrixWorld,e.projectionMatrixInverse),a.uCam.value.setFromMatrixPosition(e.matrixWorld),a.uFrame.value=this.frame%16,this.pass(this.mFog,this.fog);let o=this.mComp.uniforms;o.tC.value=this.main.texture,o.tF.value=this.fog.texture,o.uTexel.value.set(1/this.fog.width,1/this.fog.height),this.pass(this.mComp,this.comp),this.mLum.uniforms.tC.value=this.comp.texture,this.pass(this.mLum,this.lum);let c=this.mExp.uniforms;c.tPrev.value=this.expA.texture,c.uDt.value=t,c.uSnap.value=this.snap>0?1:0,this.snap>0&&this.snap--,this.pass(this.mExp,this.expB);let l=this.expA;this.expA=this.expB,this.expB=l;let h=this.mDown.uniforms;h.tExp.value=this.expA.texture;let u=this.comp;for(let m=0;m<this.bloom.length;m++)h.tC.value=u.texture,h.uTexel.value.set(1/u.width,1/u.height),h.uThresh.value=m===0?.85:0,this.pass(this.mDown,this.bloom[m]),u=this.bloom[m];let f=this.mUp.uniforms;r.autoClear=!1;for(let m=this.bloom.length-1;m>0;m--)f.tC.value=this.bloom[m].texture,f.uTexel.value.set(1/this.bloom[m].width,1/this.bloom[m].height),f.uGain.value=1,this.pass(this.mUp,this.bloom[m-1]);r.autoClear=!0;let d=this.mFinal.uniforms;d.tC.value=this.comp.texture,d.tB.value=this.bloom[0].texture,d.tExp.value=this.expA.texture,d.uTime.value=n,s&&d.uSunUv.value.copy(s),this.pass(this.mFinal,null)}};var ns=(i,e,t)=>Math.min(t,Math.max(e,i)),UM=i=>{let e=i*57.2958;return e<22?1.35*e/22:e<50?1.35-.75*(e-22)/28:Math.max(.05,.6-.55*(e-50)/40)},OM=i=>.08+1.25*Math.sin(i)**2,Hu=class{constructor(e,t,n={}){this.c=e,this.x=t.x,this.z=t.z,this.heading=t.heading,this.u=0,this.v=0,this.r=0,this.heel=0,this.heelV=0,this.pitch=0,this.pitchV=0,this.heave=0,this.rudder=0,this.boom=.5,this.fill=0,this.luff=0,this.sailUp=1,this.sailSet=1,this.mass=1500,this.Iz=6500,this.area=n.sailArea||24,this.len=n.length||7.5,this.windDir=t.heading-.5,this.windBase=3.6,this.wind=[0,0],this.app=[0,0],this.appSpeed=0,this.gust=1,this.impact=0,this.scrape=0,this.tacked=!1,this.g=[0,0],this.t=0,this.clear=8}windAt(e,t,n,s){let r=this.c.dist(e,t),a=this.c.grad(e,t,this.g),o=Math.sin(this.windDir),c=Math.cos(this.windDir),l=1-ns((r-2)/11,0,1),h=o*a[0]+c*a[1];o-=a[0]*h*l,c-=a[1]*h*l;let u=Math.hypot(o,c);if(u<.5){let m=-a[1],x=a[0],g=m*Math.sin(this.windDir)+x*Math.cos(this.windDir)>=0?1:-1;o=o+m*g*(.5-u),c=c+x*g*(.5-u),u=Math.hypot(o,c)}let f=.72+.55*Fa(e/46+n*.07,t/46-n*.05)+.18*Math.sin(n*.37+e*.02),d=this.windBase*f*(.62+.38*ns(r/8,0,1));return this.gust=f,s[0]=o/u*d*Math.max(u,.55),s[1]=c/u*d*Math.max(u,.55),s}step(e,t,n){this.t=n;let s=Math.sin(this.heading),r=Math.cos(this.heading);{let be=this.heading+.62*(this._side||(this._side=1))-this.windDir;be=Math.atan2(Math.sin(be),Math.cos(be)),this.windDir+=ns(be,-1,1)*e*.09}let a=this.windAt(this.x,this.z,n,this.wind),o=s*this.u+r*this.v,c=r*this.u-s*this.v,l=a[0]-o,h=a[1]-c;this.app[0]=l,this.app[1]=h;let u=Math.hypot(l,h)+1e-6;this.appSpeed=u;let f=(l*s+h*r)/u,d=(l*r-h*s)/u,m=Math.acos(ns(-f,-1,1)),x=d>=0?1:-1;Math.abs(d)>.2&&(this._side=-x);let g=x*ns(m-.37,.1,1.45),p=this.boom;this.boom+=(g-this.boom)*(1-Math.exp(-e*(Math.sign(g)!==Math.sign(this.boom)?2.2:3.5))),this.tacked=p>0!=this.boom>0&&Math.abs(g)>.2;let b=ns(m-Math.abs(this.boom),0,1.6);this.sailSet+=(this.sailUp-this.sailSet)*(1-Math.exp(-e*1.5));let y=ns(b/.17,0,1)*this.sailSet,_=y*ns(u/3.2,.25,1.15);this.fill+=(x*_-this.fill)*(1-Math.exp(-e*4)),this.luff=ns((1-y)*ns(u/2.5,0,1)+(this.tacked?1:0),0,1);let S=.5*1.2*u*u*this.area*y*1.9,T=S*UM(b),v=S*OM(b),w=T*(x*d)+v*f,F=T*(x*-f)+v*d,P=F,O=t.scull||0;w+=O*330,t.brake&&(w-=this.u>.15?420:170),w-=22*this.u+58*this.u*Math.abs(this.u)+30*Math.abs(this.v)*this.u,F-=1100*this.v+3200*this.v*Math.abs(this.v),this.rudder+=(ns(t.steer||0,-1,1)*.6-this.rudder)*(1-Math.exp(-e*5.5));let k=this.u*Math.abs(this.u)+(this.u>=0?.22:-.22)+O*.25,Y=3400*this.rudder*k-P*.32-(3400*this.r+7e3*this.r*Math.abs(this.r))*(.7+Math.abs(this.u)*.5);Y+=O*Math.sin(n*5.2)*120,w-=Math.abs(this.rudder)*60*this.u*Math.abs(this.u);let L=Eg(this.x,this.z);if(L>0){let ae=-this.x,be=-228-this.z,He=Math.hypot(ae,be)||1,et=Math.min(L,.25)*9e3;w+=(ae*s+be*r)/He*et,F+=(ae*r-be*s)/He*et}this.edge=L,this.u+=(w/this.mass+this.v*this.r)*e,this.v+=(F/(this.mass*1.6)-this.u*this.r*.35)*e,this.r+=Y/this.Iz*e,this.heading+=this.r*e,this.x+=(s*this.u+r*this.v)*e,this.z+=(r*this.u-s*this.v)*e;let H=5200,Q=2600,Z=P*3.3*2.1+this.r*this.u*900;this.heelV+=((Z-H*this.heel)/Q-1.7*this.heelV)*e,this.heel+=this.heelV*e,this.heel=ns(this.heel,-.3,.3);let ye=-.012*this.u*this.u-.004*w/100+.012*Math.sin(n*1.3+this.x*.2)*(.4+this.gust*.5);this.pitchV+=((ye-this.pitch)*14-3.2*this.pitchV)*e,this.pitch+=this.pitchV*e,this.heave=.018*Math.sin(n*1.1)+.012*Math.sin(n*1.73+1)-.01*Math.abs(this.u),this.impact=0,this.scrape=0;let q=9;for(let[ae,be]of[[this.len*.36,.7],[0,1.08],[-this.len*.36,.8]]){let He=Math.sin(this.heading),et=Math.cos(this.heading),te=this.x+He*ae,Ae=this.z+et*ae,ve=this.c.dist(te,Ae)-be;if(ve<q&&(q=ve),ve>=0)continue;let Ye=this.c.grad(te,Ae,this.g);this.x-=Ye[0]*ve,this.z-=Ye[1]*ve;let N=He*this.u+et*this.v+this.r*(et*ae),K=et*this.u-He*this.v-this.r*(He*ae),ce=N*Ye[0]+K*Ye[1];if(ce<0){let he=He*ae*Ye[1]-et*ae*Ye[0],we=-1.25*ce/(1/this.mass+he*he/this.Iz),Je=Ye[0]*we,Ue=Ye[1]*we;this.u+=(Je*He+Ue*et)/this.mass,this.v+=(Je*et-Ue*He)/(this.mass*1.6),this.r+=-he*we/this.Iz;let it=-Ye[1],Ze=Ye[0],Oe=N*it+K*Ze;this.u-=(it*He+Ze*et)*Oe*.012,this.impact=Math.max(this.impact,-ce),this.scrape=Math.max(this.scrape,Math.abs(Oe))}}this.clear=q,this.speed=Math.hypot(this.u,this.v)}};var jt=Math.PI,_t=Math.sin,di=Math.cos,_n=Math.abs,pi=Math.pow,Sn=Math.max,dn=Math.min,Gu=Math.sqrt,vr=(i,e,t)=>i<e?e:i>t?t:i,qt=(i,e,t)=>i+(e-i)*t,Os=(i,e,t)=>{let n=vr((t-i)/(e-i),0,1);return n*n*(3-2*n)},ne=(i=0,e=0,t=0)=>new U(i,e,t);function xl(i){return()=>{i|=0,i=i+1831565813|0;let e=Math.imul(i^i>>>15,1|i);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296}}var ii=xl(20240611),BM=i=>new Promise(e=>{let t=0,n=()=>i.image&&i.image.width>0||t++>600?e(i):setTimeout(n,40);n()});function Dg(i,e,t){let n=i.clone();return n.repeat.set(e,t),BM(i).then(()=>{n.needsUpdate=!0}),n}function Ug(i,e,t){let n=i.onBeforeCompile,s=i.customProgramCacheKey;return i.onBeforeCompile=function(r,a){n&&n.call(this,r,a),t(r,a)},i.customProgramCacheKey=function(){return(s?s.call(this):"")+"|"+e},i.needsUpdate=!0,i}var Lg=[[.75,.86],[.58,.69],[.415,.52],[.245,.35],[.085,.185]],fi=class{constructor(e){this.kind=e,this.p=[],this.n=[],this.uv=[],this.i=[],this.t=[],this.w=[],this.tint=[1,1,1],this.wear=0,this.tintFn=null,this.piece(.1)}piece(e=.1){this.u0=ii()*9,this.r0=ii()*5;let t=Lg[ii()*Lg.length|0],n=ii()<.5;return this.b0=t[n?0:1],this.b1=t[n?1:0],this.pw=e,this}paint(e,t,n=.08){let s=1+(ii()-.5)*2*n;return this.tint=[e[0]*s,e[1]*s*(1+(ii()-.5)*n),e[2]*s],this.wear=t,this}v(e,t,n,s,r,a,o,c){let l=this.p.length/3;this.p.push(e,t,n),this.n.push(s,r,a);let h,u;if(this.kind==="paint"?(h=this.u0+o/1.3,u=this.b0+(this.b1-this.b0)*c):this.kind==="wood"?(h=this.r0+c*this.pw/.6,u=this.u0+o/.9):this.kind==="rope"?(h=o/this.pw,u=c):(h=this.u0+o/.4,u=this.r0+c*this.pw/.4),this.uv.push(h,u),this.kind==="paint"){let f=this.tint,d=this.wear;if(this.tintFn){let m=this.tintFn(e,t,n);m&&(f=m[0],d=m[1])}this.t.push(f[0],f[1],f[2]),this.w.push(d)}return l}tri(e,t,n){let s=this.p,r=this.n,a=s[e*3],o=s[e*3+1],c=s[e*3+2],l=s[t*3]-a,h=s[t*3+1]-o,u=s[t*3+2]-c,f=s[n*3]-a,d=s[n*3+1]-o,m=s[n*3+2]-c,x=h*m-u*d,g=u*f-l*m,p=l*d-h*f,b=x*(r[e*3]+r[t*3]+r[n*3])+g*(r[e*3+1]+r[t*3+1]+r[n*3+1])+p*(r[e*3+2]+r[t*3+2]+r[n*3+2]);x*x+g*g+p*p<1e-14||(b>=0?this.i.push(e,t,n):this.i.push(e,n,t))}quad(e,t,n,s){this.tri(e,t,n),this.tri(e,n,s)}grid(e,t,n){let s=this.p.length/3,r={};for(let a=0;a<e;a++)for(let o=0;o<t;o++)n(a,o,r),this.v(r.x,r.y,r.z,r.nx,r.ny,r.nz,r.al,r.ac);for(let a=0;a<e-1;a++)for(let o=0;o<t-1;o++){let c=s+a*t+o;this.quad(c,c+1,c+t+1,c+t)}return s}fan(e,t,n,s){let r=this.p,a=0,o=0,c=0,l=[];for(let u of e)a+=r[u*3],o+=r[u*3+1],c+=r[u*3+2];a/=e.length,o/=e.length,c/=e.length;let h=this.v(a,o,c,t,n,s,.03,.5);for(let u of e)l.push(this.v(r[u*3],r[u*3+1],r[u*3+2],t,n,s,0,.5+.4*_t(l.length*1.7)));for(let u=0;u<l.length;u++)this.tri(h,l[u],l[(u+1)%l.length])}sweep(e,t,n=0){let s=t.length,r=0,a=this.p.length/3;for(let l=0;l<e.length;l++){let h=e[l];l&&(r+=h.o.distanceTo(e[l-1].o));let u=h.sx??h.s??1,f=h.sy??h.s??1;for(let d=0;d<s;d++){let m=t[d],x=m.x*u,g=m.y*f;this.v(h.o.x+h.x.x*x+h.y.x*g,h.o.y+h.x.y*x+h.y.y*g,h.o.z+h.x.z*x+h.y.z*g,h.x.x*m.nx+h.y.x*m.ny,h.x.y*m.nx+h.y.y*m.ny,h.x.z*m.nx+h.y.z*m.ny,r,m.a)}}for(let l=0;l<e.length-1;l++)for(let h=0;h<s-1;h++){let u=a+l*s+h;this.quad(u,u+1,u+s+1,u+s)}let o=e.length,c=l=>Array.from({length:s-1},(h,u)=>a+l*s+u);if(n&1){let l=e[0].o.clone().sub(e[1].o).normalize();this.fan(c(0),l.x,l.y,l.z)}if(n&2){let l=e[o-1].o.clone().sub(e[o-2].o).normalize();this.fan(c(o-1),l.x,l.y,l.z)}return a}add(e,t,n=1,s=1){let r=this.p.length/3,a=e.attributes.position,o=e.attributes.normal,c=e.attributes.uv,l=ne(),h=new Mt().getNormalMatrix(t);for(let d=0;d<a.count;d++)l.fromBufferAttribute(a,d).applyMatrix4(t),this.p.push(l.x,l.y,l.z),l.fromBufferAttribute(o,d).applyMatrix3(h).normalize(),this.n.push(l.x,l.y,l.z),this.uv.push(this.u0+c.getX(d)*n,this.r0+c.getY(d)*s),this.kind==="paint"&&(this.t.push(...this.tint),this.w.push(this.wear));let u=e.index,f=t.determinant()<0;for(let d=0;d<u.count;d+=3){let m=r+u.getX(d),x=r+u.getX(d+1),g=r+u.getX(d+2);f?this.i.push(m,g,x):this.i.push(m,x,g)}e.dispose()}get tris(){return this.i.length/3}build(){let e=new Jt;return e.setAttribute("position",new Ot(this.p,3)),e.setAttribute("normal",new Ot(this.n,3)),e.setAttribute("uv",new Ot(this.uv,2)),this.kind==="paint"&&(e.setAttribute("aTint",new Ot(this.t,3)),e.setAttribute("aWear",new Ot(this.w,1))),e.setIndex(this.p.length/3>65535?new ar(this.i,1):new rr(this.i,1)),e.computeBoundingSphere(),e.computeBoundingBox(),e}};function br(i,e,t=.006){let n=i/2,s=e/2;return t=dn(t,n*.45,s*.45),[{x:n-t,y:s,nx:0,ny:1,a:1},{x:-n+t,y:s,nx:0,ny:1,a:0},{x:-n,y:s-t,nx:-1,ny:0,a:0},{x:-n,y:-s+t,nx:-1,ny:0,a:1},{x:-n+t,y:-s,nx:0,ny:-1,a:1},{x:n-t,y:-s,nx:0,ny:-1,a:0},{x:n,y:-s+t,nx:1,ny:0,a:0},{x:n,y:s-t,nx:1,ny:0,a:1},{x:n-t,y:s,nx:0,ny:1,a:1}]}function nc(i,e,t=!1){let n=[];for(let s=0;s<=e;s++){let r=s/e*2*jt;n.push({x:i*di(r),y:i*_t(r),nx:di(r),ny:_t(r),a:t?_n(2*s/e-1):s/e})}return n}function ml(i,e=ne(0,1,0)){let t=i.length,n=[],s=null;for(let r=0;r<t;r++){let a=i[dn(r+1,t-1)].clone().sub(i[Sn(r-1,0)]).normalize(),o=ne().crossVectors(e,a);o.lengthSq()<.001&&o.crossVectors(ne(1,0,.01),a),o.normalize(),s&&s.dot(o)<0&&o.negate(),s=o,n.push({o:i[r],x:o,y:ne().crossVectors(a,o).normalize()})}return n}var S0=(i,e)=>new Oo(i,!1,"centripetal").getPoints(e);function Kr(i,e,t,n=6,s=0,r=null){let a=ml(e);return r&&a.forEach((o,c)=>{o.s=r(c/(a.length-1))}),i.pw=t*5.5,i.sweep(a,nc(t,n),s)}function Di(i,e,t,n,s,r=14,a=2*jt){let o=new sn().setFromUnitVectors(ne(0,0,1),t.clone().normalize()),c=new $e().compose(e,o,ne(1,1,1));i.add(new zc(n,s,6,r,a),c,6,1)}function Oa(i,e,t,n,s,r=null,a=.006){let o=r||new sn,c=ne(1,0,0).applyQuaternion(o),l=ne(0,1,0).applyQuaternion(o),h=ne(0,0,1).applyQuaternion(o);i.piece(t),i.sweep([{o:e.clone().addScaledVector(h,-s/2),x:c,y:l},{o:e.clone().addScaledVector(h,s/2),x:c,y:l}],br(t,n,a),3)}var Og=1.15,Bg=-.38,xr=.03,cn=1.25,Bs=6.2,ic=i=>3.74+.13*i-.9*pi(Sn(0,.22-i),2),Ba=i=>3.46+.1*i-.7*pi(Sn(0,.15-i),2),Xi=i=>.62+(i>0?.56:.36)*pi(_n(i),2.3),bl=i=>Bg*(1-.5*pi(_n(i),4)),kM=i=>Og*(1-pi(_n(i),i>0?2.3:2.7));function ka(i,e,t=[0,0,0]){let n=_n(i),s=.85+.9*pi(n,2.5),r=e*jt/2,a=pi(_t(r),s),o=1-pi(Sn(di(r),0),1.4),c=bl(i),l=c+(Xi(i)-c)*o;return t[0]=Sn(kM(i)*a*(1+.06*o*o),.04),t[1]=l,t[2]=i*(i>0?ic(l):Ba(l)),t}function Yr(i,e){let n=ka(i,e),s=ka(dn(i+.002,1),e),r=ka(Sn(i-.002,-1),e),a=ka(i,dn(e+.002,1)),o=ka(i,Sn(e-.002,0)),c=ne(s[0]-r[0],s[1]-r[1],s[2]-r[2]).normalize(),l=ne(a[0]-o[0],a[1]-o[1],a[2]-o[2]).normalize(),h=ne().crossVectors(l,c).normalize();return h.x*(n[0]+.2)+h.y*(n[1]-1.2)<0&&h.negate(),{p:ne(n[0],n[1],n[2]),n:h,ts:c,tu:l}}var gl=(i,e)=>{let t=bl(i),n=vr((e-t)/(Xi(i)-t),0,1);return Math.acos(pi(1-n,1/1.4))*2/jt},w0=(i,e,t=xr)=>{let n=Yr(i,gl(i,e));return n.p.addScaledVector(n.n,-t)},dl=(i,e)=>i>0?i/ic(e):i/Ba(e);function E0(i){let t=new Float32Array(49),n=ka(i,0),s=[0,0,0];for(let r=1;r<=48;r++)ka(i,r/48,s),t[r]=t[r-1]+Math.hypot(s[0]-n[0],s[1]-n[1],s[2]-n[2]),n=s.slice();return t}function Vu(i,e){let t=i.length-1,n=i[t]*e,s=1;for(;s<t&&i[s]<n;)s++;return(s-1+(n-i[s-1])/Sn(i[s]-i[s-1],1e-9))/t}var zM=12,Fg=[1.25,1.25,1.25,1.25,1.25,1.25,1.25,1.2,.8,.75,.75,.7],Wu=[0];{let i=Fg.reduce((t,n)=>t+n,0),e=0;for(let t of Fg)e+=t,Wu.push(e/i)}var ni=[.05,.31,.31],T0=[.55,.085,.03],A0=[.72,.69,.6],HM=[.8,.76,.66],gr=[.5,.45,.4];function GM(){let e=document.createElement("canvas"),t=document.createElement("canvas");e.width=e.height=t.width=t.height=64;let n=e.getContext("2d"),s=t.getContext("2d"),r=n.createImageData(64,64),a=s.createImageData(64,64),o=xl(7);for(let h=0;h<64;h++)for(let u=0;u<64;u++){let f=u/64,d=h/64,m=(f*2+d*3)%1,x=_t(jt*m),g=di(jt*m)*jt,p=.86+.14*_t((f*2+d*3)*2*jt*7+_t(f*2*jt*3)*2)+(o()-.5)*.12,b=(.74+.26*pi(x,.6))*p,y=(h*64+u)*4;r.data[y]=196*b,r.data[y+1]=176*b,r.data[y+2]=146*b,r.data[y+3]=255;let _=-g*2*.22,S=-g*3*.22,T=Math.hypot(_,S,1);a.data[y]=(_/T*.5+.5)*255,a.data[y+1]=(-S/T*.5+.5)*255,a.data[y+2]=(1/T*.5+.5)*255,a.data[y+3]=255}n.putImageData(r,0,0),s.putImageData(a,0,0);let c=new Ts(e),l=new Ts(t);c.colorSpace=tn;for(let h of[c,l])h.wrapS=h.wrapT=qn,h.anisotropy=4;return{map:c,nrm:l}}var sc=.165,Jr=ne(sc,1.42,1.55),Zr=ne(sc,2.25,-3.95),_r=ne(sc,2.5,1.8),$r=ne(sc,9.9,-4),R0=$r.clone().sub(_r).normalize(),P0=ne(0,-R0.z,R0.y),Ng=Zr.clone().sub(Jr).normalize(),VM=ne(0,-Ng.z,Ng.y),I0=i=>_r.clone().lerp($r,i).addScaledVector(P0,-.32*pi(Sn(0,i-.3),2)+.05*i),D0=i=>Jr.clone().lerp(Zr,i),pl=i=>I0(i).addScaledVector(P0,.078),tc=i=>D0(i).addScaledVector(VM,-.062),Ln={z0:-4.15,z1:1.95,y0:1.3,y1:10.05};function WM(){let i=Zt?1024:2048,e=Zt?1024:2048,t=document.createElement("canvas");t.width=i,t.height=e;let n=t.getContext("2d"),s=xl(99),r=g=>(g-Ln.z0)/(Ln.z1-Ln.z0)*i,a=g=>(1-(g-Ln.y0)/(Ln.y1-Ln.y0))*e,o=i/(Ln.z1-Ln.z0),c=e/(Ln.y1-Ln.y0),l=(g,p)=>{let b=D0(g),y=I0(g);return[r(qt(b.z,y.z,p)),a(qt(b.y,y.y,p))]};n.fillStyle="#c9642a",n.fillRect(0,0,i,e);let h=.36,u=Math.ceil((Ln.z1-Ln.z0)/h);for(let g=0;g<u;g++){let p=r(Ln.z0+g*h),b=h*o;n.fillStyle=`hsl(${19+s()*7},${68+s()*10}%,${45+s()*7}%)`,n.fillRect(p,0,b+1,e);for(let _=0;_<150;_++){let S=p+s()*b,T=s()*e,v=(.3+s()*2.5)*c;n.fillStyle=s()<.5?`rgba(60,20,5,${.03+s()*.06})`:`rgba(255,190,110,${.03+s()*.06})`,n.fillRect(S,T,1+s()*4,v)}let y=n.createLinearGradient(p,0,p+b,0);y.addColorStop(0,"rgba(40,12,0,0.16)"),y.addColorStop(.2,"rgba(40,12,0,0)"),y.addColorStop(.75,"rgba(255,200,120,0.05)"),y.addColorStop(1,"rgba(40,12,0,0.12)"),n.fillStyle=y,n.fillRect(p,0,b+1,e)}for(let g=0;g<110;g++){let p=s()*i,b=s()*e,y=(.15+s()*s()*1.4)*o,_=s()<.6,S=n.createRadialGradient(p,b,0,p,b,y);S.addColorStop(0,_?`rgba(58,24,8,${.08+s()*.16})`:`rgba(240,170,95,${.06+s()*.12})`),S.addColorStop(1,"rgba(0,0,0,0)"),n.fillStyle=S,n.save(),n.translate(p,b),n.scale(1,1.5+s()*2),n.translate(-p,-b),n.fillRect(p-y,b-y,y*2,y*2),n.restore()}{let g=n.createLinearGradient(0,a(1.4),0,a(5));g.addColorStop(0,"rgba(45,20,8,0.30)"),g.addColorStop(1,"rgba(45,20,8,0)"),n.fillStyle=g,n.fillRect(0,0,i,e)}for(let g=0;g<46;g++){let p=s(),b=l(p,1),y=(.3+s()*s()*2.2)*c,_=3+s()*14,S=n.createLinearGradient(0,b[1],0,b[1]+y);S.addColorStop(0,`rgba(40,18,8,${.12+s()*.2})`),S.addColorStop(1,"rgba(40,18,8,0)"),n.fillStyle=S,n.fillRect(b[0]-_/2,b[1],_,y)}for(let g=1;g<u;g++){let p=r(Ln.z0+g*h);n.fillStyle="rgba(52,18,4,0.30)",n.fillRect(p-.016*o,0,.032*o,e),n.fillStyle="rgba(30,8,0,0.55)",n.fillRect(p-.016*o-1,0,2,e),n.fillRect(p+.016*o-1,0,2,e),n.strokeStyle="rgba(235,190,130,0.40)",n.lineWidth=1.3,n.setLineDash([5,4]);for(let b of[-.008,.008])n.beginPath(),n.moveTo(p+b*o,0),n.lineTo(p+b*o,e),n.stroke();n.setLineDash([])}for(let g of[.15,.31]){n.strokeStyle="rgba(55,20,6,0.30)",n.lineWidth=.07*c,n.beginPath();for(let p=0;p<=1.001;p+=.05){let b=l(p,g*(1-.35*p));p?n.lineTo(b[0],b[1]):n.moveTo(b[0],b[1])}n.stroke()}for(let g=0;g<4;g++){let p=l(.15+s()*.8,.1+s()*.75),b=(.2+s()*.3)*o,y=(.25+s()*.4)*c;n.save(),n.translate(p[0],p[1]),n.rotate((s()-.5)*.3),n.fillStyle=`hsla(${16+s()*9},${58+s()*14}%,${38+s()*10}%,0.8)`,n.fillRect(-b/2,-y/2,b,y),n.strokeStyle="rgba(30,8,0,0.6)",n.lineWidth=2,n.strokeRect(-b/2,-y/2,b,y),n.strokeStyle="rgba(235,190,130,0.5)",n.setLineDash([5,4]),n.strokeRect(-b/2+5,-y/2+5,b-10,y-10),n.setLineDash([]),n.restore()}let f=()=>{n.beginPath();let g=l(0,0);n.moveTo(g[0],g[1]);for(let p=.05;p<=1.001;p+=.05){let b=l(p,0);n.lineTo(b[0],b[1])}for(let p=1;p>=-.001;p-=.05){let b=l(Sn(p,0),1);n.lineTo(b[0],b[1])}n.closePath()};n.lineJoin="round",f(),n.strokeStyle="rgba(50,18,5,0.42)",n.lineWidth=.16*o,n.stroke(),f(),n.strokeStyle="rgba(28,8,0,0.5)",n.lineWidth=.035*o,n.stroke();let m=[[.62,.965,.16,.1],[.7,.93,.06,.09],[.76,.955,.1,.07],[.83,.9,.05,.11],[.88,.94,.09,.08],[.5,.975,.11,.05],[.22,.95,.1,.16],[.3,.9,.04,.07],[.965,.52,.12,.2],[.95,.6,.05,.07],[.93,.27,.05,.09],[.57,.62,.04,.08],[.72,.74,.03,.09],[.985,.78,.07,.12],[.99,.36,.05,.08]].map(g=>{let p=l(g[0],g[1]);return[p[0],p[1],g[2]*o,g[3]*c,(s()-.5)*.6]});for(let g of[0,1])for(let p of m){n.globalCompositeOperation=g?"destination-out":"source-over",n.fillStyle=g?"#000":"rgba(48,20,8,0.5)";let b=xl(p[0]*13+p[1]*7|0),y=11,_=[];for(let T=0;T<y;T++)_.push(.55+b()*.7);n.save(),n.translate(p[0],p[1]),n.rotate(p[4]),n.beginPath();let S=g?1:1.28;for(let T=0;T<=y;T++){let v=T/y*2*jt,w=_[T%y]*S,F=di(v)*p[2]*w,P=_t(v)*p[3]*w;T?n.lineTo(F,P):n.moveTo(F,P)}n.closePath(),n.fill(),n.restore()}n.globalCompositeOperation="source-over";let x=new Ts(t);return x.colorSpace=tn,x.anisotropy=8,x.wrapS=x.wrapT=Wn,x}function qM(){let e=document.createElement("canvas");e.width=e.height=128;let t=e.getContext("2d");t.fillStyle="#0a0a0a",t.fillRect(0,0,128,128);let n=t.createRadialGradient(64,64,6,64,64,58);n.addColorStop(0,"#ffe23a"),n.addColorStop(.55,"#f5c81c"),n.addColorStop(.9,"#c98f08"),n.addColorStop(1,"#3a2600"),t.fillStyle=n,t.beginPath(),t.arc(64,64,58,0,2*jt),t.fill(),t.strokeStyle="rgba(120,70,0,0.35)";for(let r=0;r<48;r++){let a=r/48*2*jt;t.beginPath(),t.moveTo(64+di(a)*20,64+_t(a)*20),t.lineTo(64+di(a)*54,64+_t(a)*54),t.stroke()}t.fillStyle="#050505",t.beginPath(),t.ellipse(64,64,21,37,0,0,2*jt),t.fill();let s=new Ts(e);return s.colorSpace=tn,s}function C0(i){i.updateMatrixWorld(!0);let e=new Map,t=ne();i.traverse(s=>{if(!s.isMesh)return;s.material.transmission>0&&(s.material=s.material.clone(),s.material.transmission=0,s.material.thickness=0);let r=s.material.name+(s.material.transparent?"t":"o"),a=e.get(r);a||(a={m:s.material,p:[],n:[],uv:[],i:[]},e.set(r,a));let o=s.geometry,c=o.attributes.position,l=o.attributes.normal,h=o.attributes.uv,u=a.p.length/3,f=new Mt().getNormalMatrix(s.matrixWorld);for(let m=0;m<c.count;m++)t.fromBufferAttribute(c,m).applyMatrix4(s.matrixWorld),a.p.push(t.x,t.y,t.z),t.fromBufferAttribute(l,m).applyMatrix3(f).normalize(),a.n.push(t.x,t.y,t.z),a.uv.push(h.getX(m),h.getY(m));let d=o.index;for(let m=0;m<d.count;m++)a.i.push(u+d.getX(m))});let n=new un;for(let s of e.values()){let r=new Jt;r.setAttribute("position",new Ot(s.p,3)),r.setAttribute("normal",new Ot(s.n,3)),r.setAttribute("uv",new Ot(s.uv,2)),r.setIndex(s.i);let a=new kt(r,s.m);a.castShadow=a.receiveShadow=!0,s.m.transparent&&(a.castShadow=!1,s.m.depthWrite=!1),n.add(a)}return n}async function kg(){let i=new un;i.name="boat";let[e,t,n,s,r,a]=await Promise.all(["cat","wooden_bucket_01","wooden_crate_01","wooden_lantern_01","lantern_brass","brass_pot_01"].map(La)),o=Us((Zt?"tex_s/":"tex/")+"wood_peeling_paint_weathered_d.webp",{srgb:!0}),c=Fu("blue_painted_planks");c.color.setRGB(1,1,1),c.normalScale.set(1.2,1.2),Ug(c,"boatpaint",R=>{R.uniforms.uPeel={value:o},R.vertexShader=R.vertexShader.replace("#include <common>",`#include <common>
attribute vec3 aTint; attribute float aWear; varying vec3 vTintB; varying float vWearB; varying vec3 vObjB;`).replace("#include <begin_vertex>",`#include <begin_vertex>
 vTintB = aTint; vWearB = aWear; vObjB = position;`),R.fragmentShader=R.fragmentShader.replace("#include <common>",`#include <common>
uniform sampler2D uPeel; varying vec3 vTintB; varying float vWearB; varying vec3 vObjB; float bWet;`).replace("#include <map_fragment>",`#include <map_fragment>
      { vec3 A = diffuseColor.rgb; float lum = dot(A, vec3(0.3, 0.5, 0.2)); float l = clamp(lum / 0.115, 0.22, 2.0);
        vec3 Mq = texture2D(uPeel, vMapUv * vec2(0.9, 2.3) + vec2(0.13, 0.31)).rgb; vec3 Mc = texture2D(uPeel, vMapUv * vec2(0.19, 0.55) + vec2(0.6, 0.2)).rgb;
        float k1 = smoothstep(0.0, 0.07, Mq.r - Mq.b), k2 = smoothstep(0.0, 0.07, Mc.r - Mc.b);
        float inside = step(1.5, vWearB), wear = vWearB - 2.0 * inside, y = vObjB.y;
        wear += (1.0 - inside) * 0.42 * smoothstep(0.42, 0.02, y) * step(wear, 0.94);
        float bare = smoothstep(0.44, 0.56, wear + (k1 - 0.5) * 0.5 + (k2 - 0.5) * 0.42 + (l - 1.0) * 0.12);
        vec3 woodC = mix(vec3(0.33, 0.25, 0.18) * l, Mq * 2.1 + vec3(0.02), k1 * 0.55);
        vec3 paintC = vTintB * (0.25 + 0.75 * l); paintC = mix(paintC, paintC * vec3(0.8, 0.72, 0.6), k2 * 0.35 * (1.0 - bare));
        vec3 c = mix(paintC, woodC, bare);
        bWet = (1.0 - inside) * smoothstep(0.2, 0.03, y + (k2 - 0.5) * 0.07 + (k1 - 0.5) * 0.03);
        c = mix(c, vec3(0.045, 0.06, 0.028) * (0.5 + 0.6 * l), bWet * 0.86);
        c = mix(c, c * vec3(0.72, 0.9, 0.6), (1.0 - inside) * smoothstep(0.42, 0.15, y) * 0.5 * k2);
        c *= mix(1.0, 0.55, inside * smoothstep(0.15, -0.3, y));
        diffuseColor.rgb = c; }`).replace("#include <roughnessmap_fragment>",`#include <roughnessmap_fragment>
 roughnessFactor = mix(roughnessFactor, 0.3, bWet * 0.8);`)});let l=Fu("rough_wood");l.color.setRGB(1.05,.88,.7);let h=Fu("rusty_metal_02",{metal:!0});h.color.setRGB(.42,.27,.2),h.metalness=.75;let u=GM(),f=new ei({map:u.map,normalMap:u.nrm,roughness:.95,color:new at(.5,.44,.36)}),d=new ei({map:u.map,normalMap:u.nrm,roughness:.95,color:new at(.14,.095,.065)}),m={normalMap:Us((Zt?"tex_s/":"tex/")+"fabric_pattern_07_n.webp")},x=new ei({map:WM(),normalMap:Dg(m.normalMap,14,20),normalScale:new ut(.7,.7),roughness:.93,metalness:0,side:Dn,alphaTest:.5});x.userData.translucent=.6;let g=new ei({color:new at(.36,.115,.035),normalMap:Dg(m.normalMap,1,1),roughness:.95}),p=(R,G)=>{let W=new kt(R.build(),G);return W.castShadow=W.receiveShadow=!0,W},b=new fi("paint"),y=new fi("iron"),_=new fi("rope"),S=new fi("rope"),T=84,v=[],w=[];for(let R=0;R<=T;R++){let G=-1+2*R/T;v.push(G);let W=E0(G);w.push(Wu.map(re=>Vu(W,re)))}let F=(R,G,W)=>Yr(v[R],qt(w[R][G],w[R][G+1],W));for(let R of[1,-1])for(let G=0;G<zM;G++){let[W,re]=G>=11?[ni,.3]:G>=9?[T0,.27]:G===8?[ni,.36]:[A0,.5+.035*(7-G)];b.piece(),b.paint(W,re+(ii()-.5)*.12,.1);let oe=b.wear,me=ii()*.004,ke=[0,.09,.91,1],ge=[-.009,me,me,-.009],We=[0],ft=F(0,G,.5).p;for(let xt=1;xt<=T;xt++){let St=F(xt,G,.5).p;We.push(We[xt-1]+St.distanceTo(ft)),ft=St}b.grid(T+1,4,(xt,St,Wt)=>{let Ut=F(xt,G,ke[St]),mt=Ut.n.clone();St===0&&mt.addScaledVector(Ut.tu,-.9).normalize(),St===3&&mt.addScaledVector(Ut.tu,.9).normalize(),Wt.x=R*(Ut.p.x+Ut.n.x*ge[St]),Wt.y=Ut.p.y+Ut.n.y*ge[St],Wt.z=Ut.p.z+Ut.n.z*ge[St],Wt.nx=R*mt.x,Wt.ny=mt.y,Wt.nz=mt.z,Wt.al=We[xt],Wt.ac=ke[St],b.wear=St===0||St===3?dn(oe+.4,.93):oe}),b.piece(),b.paint(G>=8?ni:gr,2+(G>=8?.55:.9),.1),b.grid(T+1,2,(xt,St,Wt)=>{let Ut=F(xt,G,St);Wt.x=R*(Ut.p.x-Ut.n.x*xr),Wt.y=Ut.p.y-Ut.n.y*xr,Wt.z=Ut.p.z-Ut.n.z*xr,Wt.nx=-R*Ut.n.x,Wt.ny=-Ut.n.y,Wt.nz=-Ut.n.z,Wt.al=We[xt],Wt.ac=St})}let P=(R,G,W,re)=>{let oe=[];for(let me=0;me<=W;me++)oe.push(re(qt(R,G,me/W)));return oe};for(let R of[1,-1]){let G=W=>(W.x*=R,W);{let W=P(-.985,.985,70,oe=>Yr(oe,1)),re=W.map((oe,me)=>{let ke=ne(oe.n.x,0,oe.n.z).normalize(),ge=W[dn(me+1,70)].p.clone().sub(W[Sn(me-1,0)].p).normalize(),We=ke.clone().addScaledVector(ge,-ge.dot(ke)).normalize(),ft=ne().crossVectors(ge,We);return ft.y<0&&ft.negate(),{o:G(oe.p.clone().addScaledVector(ke,-.02).add(ne(0,.016,0))),x:G(We),y:G(ft)}});b.piece(),b.paint(ni,.42),b.sweep(re,br(.095,.036,.009))}for(let[W,re,oe,me,ke]of[[Wu[9],.03,.05,ni,.5],[Wu[11]+.004,.02,.032,ni,.45]]){let ge=P(-.975,.975,70,We=>Yr(We,Vu(E0(We),W)));b.piece(),b.paint(me,ke),b.sweep(ge.map(We=>({o:G(We.p.clone().addScaledVector(We.n,re*.3)),x:G(We.n.clone()),y:G(ne().crossVectors(We.ts,We.n))})),br(re,oe,.012))}{let W=P(-.9,.86,44,re=>Yr(re,gl(re,Xi(re)-.25)));b.piece(),b.paint(gr,2.95),b.sweep(W.map(re=>({o:G(re.p.clone().addScaledVector(re.n,-(xr+.04+.012))),x:G(re.n.clone()),y:G(ne().crossVectors(re.ts,re.n))})),br(.026,.06,.006))}for(let W=-.9;W<=.91;W+=.072){let re=E0(W),oe=[],me=dn(Vu(re,.975),W>.655?gl(W,Xi(W)-.13):W<-.69?gl(W,Xi(W)-.23):1);for(let ke=0;ke<=11;ke++){let ge=Yr(W,qt(Vu(re,.02),me,ke/11));oe.push({o:G(ge.p.clone().addScaledVector(ge.n,-(xr+.019))),x:G(ge.ts.clone()),y:G(ge.n.clone().negate())})}b.piece(),b.paint(ii()<.3?ni:gr,2.82+ii()*.15),b.sweep(oe,br(.044,.04,.007))}}let O=Xi(1)+.34,k=Xi(-1)-.03;{let R=[];for(let re=0;re<=8;re++){let oe=qt(k,bl(-1),re/8);R.push(ne(0,oe,-Ba(oe)))}for(let re=1;re<44;re++){let oe=-1+2*re/44,me=bl(oe);R.push(ne(0,me,oe*(oe>0?ic(me):Ba(me))))}for(let re=0;re<=12;re++){let oe=qt(bl(1),O,re/12);R.push(ne(0,oe,ic(oe)+.1*pi(Sn(0,oe-Xi(1))/.34,2)))}for(let re=0;re<2;re++){let oe=[R[0]];for(let me=0;me<R.length-1;me++)oe.push(R[me].clone().lerp(R[me+1],.25),R[me].clone().lerp(R[me+1],.75));oe.push(R[R.length-1]),R=oe}let G=ne(1,0,0),W=R.map((re,oe)=>{let me=R[dn(oe+1,R.length-1)].clone().sub(R[Sn(oe-1,0)]).normalize(),ke=ne().crossVectors(G,me);return{o:re.clone().addScaledVector(ke,.035),x:G,y:ke}});b.piece(),b.tintFn=(re,oe)=>oe>.86?[ni,.4]:oe>.62?[T0,.4]:[A0,.62],b.sweep(W,br(.105,.18,.014),3),b.tintFn=null}function Y(R,G,W,re){let oe=[];for(let me=0;me<=80;me++){let ke=qt(R,G,me/80),ge=w0(ke,W(ke),re);oe.push([ge.x,ge.z,ge.y])}return oe}let L=(R,G)=>{for(let W=1;W<R.length;W++)if((R[W][0]-G)*(R[W-1][0]-G)<=0)return qt(R[W-1][1],R[W][1],(G-R[W-1][0])/(R[W][0]-R[W-1][0]||1));return null},H=(R,G)=>{for(let W=1;W<R.length;W++)if((R[W][1]-G)*(R[W-1][1]-G)<=0)return qt(R[W-1][2],R[W][2],(G-R[W-1][1])/(R[W][1]-R[W-1][1]||1));return G>R[0][1]==R[R.length-1][1]>R[0][1]?R[R.length-1][2]:R[0][2]};function Q(R,G,W,re,oe,me,ke,ge=8){let We=br(W-G,ke,.005),ft=(G+W)/2,xt=We.length;R.piece();let St=R.grid(ge+1,xt,(mt,Cn,an)=>{let hn=We[Cn],ai=ft+hn.x,Cr=re(_n(ai)),ys=oe(_n(ai)),Yi=qt(Cr,ys,mt/ge);an.x=ai,an.z=Yi,an.y=me(Yi)+hn.y-ke/2,an.nx=hn.nx,an.ny=hn.ny,an.nz=0,an.al=Yi,an.ac=hn.a}),Wt=mt=>Array.from({length:xt-1},(Cn,an)=>St+mt*xt+an),Ut=Math.sign(oe(_n(ft))-re(_n(ft)));R.fan(Wt(0),0,0,-Ut),R.fan(Wt(ge),0,0,Ut)}let Z=R=>Xi(R)-.1,ye=.665,q=Y(ye,.9995,Z,xr-.004),ae=q[0][1],be=q[q.length-1][1]-.05,He=R=>H(q,vr(R,ae,q[q.length-1][1]));for(let R=-.065;R>-1;R-=.135)for(let G of R===-.065?[1]:[1,-1]){let W=G>0?R:-R-.13,re=W+.13;dn(_n(W),_n(re))>q[0][0]-.02||(b.paint(ni,2+.38+ii()*.2,.12),Q(b,W,re,()=>ae,me=>dn(L(q,dn(me,q[0][0]))??be,be),He,.026,8))}let et=R=>Xi(R)-.2,te=-.7,Ae=Y(te,-.9995,et,xr-.004),ve=Ae[0][1],Ye=Ae[Ae.length-1][1]+.05,N=R=>H(Ae,vr(R,Ae[Ae.length-1][1],ve));for(let R=-.065;R>-1;R-=.135)for(let G of R===-.065?[1]:[1,-1]){let W=G>0?R:-R-.13,re=W+.13;dn(_n(W),_n(re))>Ae[0][0]-.02||(b.paint(ni,2+.45+ii()*.2,.12),Q(b,W,re,()=>ve,me=>Sn(L(Ae,dn(me,Ae[0][0]))??Ye,Ye),N,.026,6))}let K=-.085,ce=Y(-.74,.7,()=>K-.012,.085),he=Sn(...ce.map(R=>R[0])),we=R=>{for(let G=1;G<ce.length;G++)if(ce[G][0]>=R)return G===1?ce[0][1]:qt(ce[G-1][1],ce[G][1],(R-ce[G-1][0])/(ce[G][0]-ce[G-1][0]));return 0},Je=R=>{for(let G=ce.length-2;G>=0;G--)if(ce[G][0]>=R)return G===ce.length-2?ce[ce.length-1][1]:qt(ce[G+1][1],ce[G][1],(R-ce[G+1][0])/(ce[G][0]-ce[G+1][0]));return 0};for(let R=-.07;R>-1;R-=.148)for(let G of R===-.07?[1]:[1,-1]){let W=G>0?R:-R-.14,re=W+.14;Sn(_n(W),_n(re))>he-.03||(b.paint(ii()<.5?ni:gr,2+.62+ii()*.3,.15),Q(b,W,re,we,Je,()=>K,.022,4))}let Ue=new sn,it=new sn().setFromAxisAngle(ne(0,1,0),jt/2),Ze=(R,G,W,re,oe,me,ke=0)=>{let ge=dl(R,G),We=w0(ge,G-re/2).x+ke;return b.paint(oe,me),Oa(b,ne(0,G-re/2,R),W,re,We*2,it,.008),We};for(let R of[-2.2,-1.5,-.2,.55,1.9])Ze(R,K-.022,.06,.07,gr,2.95,-.05);Ze(ae-.02,He(ae)-0,.07,.1,ni,2.5),Ze(ve+.02,N(ve)-0,.07,.1,ni,2.5);let Oe=R=>Xi(dl(R,.5))-.25+.03+.028;Ze(cn,Oe(cn),.34,.04,ni,2.5),Ze(-.75,Oe(-.75),.22,.036,ni,2.55),b.paint(gr,2.95),Oa(b,ne(0,-.14,cn),.26,.2,.36,Ue,.012),b.paint(ni,2.6),Oa(b,ne(0,Oe(cn)+.022,cn+.15),.34,.05,.07,Ue,.01),Oa(b,ne(0,Oe(cn)+.022,cn-.15),.34,.05,.07,Ue,.01);let lt=R=>qt(.115,.068,Os(.4,Bs,R));{let R=[];for(let W=0;W<=16;W++){let re=qt(-.22,Bs,W/16);R.push({o:ne(.004*_t(re*1.3),re,cn+.006*_t(re*.9)),x:ne(1,0,0),y:ne(0,0,1),s:lt(re)/.115})}R.push({o:ne(0,Bs+.03,cn),x:ne(1,0,0),y:ne(0,0,1),s:.35}),b.piece(),b.paint(HM,.5,.03),b.b0=.415,b.b1=.52,b.sweep(R,nc(.115,14,!0),2)}let ot=ne(0,1,0);for(let R of[Oe(cn)+.09,1.2,3.1,5.72])Di(y,ne(0,R,cn),ot,lt(R)+.004,.013,16);{let R=new $e().compose(ne(0,5.72,cn),new sn,ne(1,1,1));y.add(new Sa(lt(5.72)+.006,lt(5.72)+.006,.07,14,1,!0),R,2,.3)}b.paint(gr,.96),Oa(b,ne(0,Bs-.16,cn-.115),.05,.16,.09,Ue,.012),Di(y,ne(0,Bs-.16,cn-.115),ne(1,0,0),.05,.008,12);let yt=(R,G=0,W=0)=>{let re=dl(R,Xi(R>0?R/3.8:R/3.5)),oe=Yr(re,1),me=ne(oe.n.x,0,oe.n.z).normalize();return oe.p.addScaledVector(me,G).add(ne(0,W,0))},X=(R,G,W,re=0,oe=6)=>Kr(R,re?S0(G,re):G,W,oe);for(let R of[1,-1]){let G=[];for(let[ge,We]of[[cn-.22,.02],[cn-.78,-.03]]){let ft=yt(ge,-.02,.045);ft.x*=R;let xt=ne(R*.065,5.7,cn+We),St=xt.clone().sub(ft).normalize(),Wt=ft.clone().addScaledVector(St,.14),Ut=ft.clone().addScaledVector(St,.62);X(_,[Ut,xt],.011),X(S,[Wt,ft.clone().addScaledVector(St,.3),Ut],.024,6,7),X(S,[Ut,Ut.clone().addScaledVector(St,.12)],.016),Di(y,ft.clone().addScaledVector(St,.06),ne(0,0,1),.045,.009,12);let mt=yt(ge,.012,-.16);mt.x*=R;let Cn=new $e().compose(mt,new sn().setFromAxisAngle(ne(0,0,1),R*.06),ne(1,1,1));y.add(new Qi(.012,.34,.04),Cn,.3,1),G.push([ft,St])}let W=G[0][0].clone().addScaledVector(G[0][1],1.25),re=G[1][0].clone().addScaledVector(G[1][1],1.27),oe=re.clone().sub(W),me=W.clone().add(re).multiplyScalar(.5),ke=new sn().setFromUnitVectors(ne(0,0,1),oe.clone().normalize());b.paint(gr,.97),Oa(b,me,.035,.022,oe.length()+.16,ke,.006);for(let ge of[W,re])Di(S,ge,oe,.022,.006,8)}let I=ne(0,O-.1,ic(O-.1)-.085);{let R=ne(0,5.74,cn+.07),G=R.clone().sub(I).normalize(),W=new sn().setFromUnitVectors(ne(0,1,0),G),re=me=>I.clone().addScaledVector(G,me);Di(y,I.clone().add(ne(0,0,-.02)),ne(1,0,0),.04,.009,12),Di(y,re(.075),ne(0,0,1).applyQuaternion(W).cross(G).normalize(),.035,.008,12);let oe=(me,ke,ge,We=0,ft=6)=>{let xt=new $e().compose(re((me+ke)/2).add(ne(We,0,0)),W,ne(1,1,1));y.add(new Sa(ge,ge,ke-me,ft,1),xt,1,.5)};oe(.11,.22,.011),oe(.2,.245,.027,0,8),oe(.22,.58,.009,.024),oe(.22,.58,.009,-.024),oe(.555,.6,.027,0,8),oe(.58,.7,.011),Di(y,re(.735),ne(1,0,0),.034,.008,10),X(S,[re(.77),re(1.05)],.018),X(_,[re(.77),R],.012)}X(_,[ne(.02,Bs-.2,cn-.16),ne(.03,3.4,cn-.145),ne(.05,1.12,cn-.15)],.009,8),b.paint(gr,.97),Oa(b,ne(.05,1.08,cn-.132),.03,.2,.035,Ue,.008);for(let R=0;R<4;R++)Di(_,ne(.05,1.03+R*.022,cn-.138),ne(.15,1,.1),.03,.009,9);let pe=ne(0,He(2.74)+.005,2.74),C=ne(0,N(-2.98)+.005,-2.98),Fe=yt(-3.22,-.03,.04);Fe.x*=-1;for(let R of[pe,C]){Di(y,R.clone().add(ne(0,0,0)),ne(0,0,1),.05,.01,12,jt);let G=new $e().makeTranslation(R.x,R.y+.003,R.z);y.add(new Qi(.16,.008,.05),G,.4,.2)}Di(y,Fe,ne(0,0,1),.035,.008,10);{let R=yt(2.98,-.04,.03);R.x*=-1;let G=[R,R.clone().add(ne(0,.5,0)),R.clone().add(ne(.02,.78,.01)),R.clone().add(ne(.09,.86,.03)),R.clone().add(ne(.15,.82,.05))];Kr(y,S0(G,14),.009,6,3)}let Le=(()=>{let R=yt(2.98,-.04,.03);return R.x*=-1,R.add(ne(.15,.8,.05))})();{let R=ne(.27,He(2.78)+.014,2.78),G=[];for(let W=0;W<=150;W++){let re=W/150*2*jt*7.3,oe=W<70?0:1,me=oe?.19-(W-70)/80*.09:.115+W/70*.1;G.push(ne(R.x+di(re)*me,R.y+oe*.027+.002*_t(re*3),R.z+_t(re)*me*.92))}G.push(ne(R.x-.12,R.y,R.z-.2),ne(pe.x+.04,pe.y+.03,pe.z)),Kr(_,G,.014,6,3)}let Me=new fi("rope");{Kr(Me,[ne(0,0,.012),ne(.004,-.07,.008),ne(0,-.15,0)],.007,5),Kr(Me,[ne(0,0,-.012),ne(-.004,-.07,-.008),ne(0,-.15,0)],.007,5);let R=[[.013,-.13],[.03,-.15],[.05,-.19],[.057,-.26],[.057,-.36],[.05,-.43],[.033,-.47],[.02,-.49],[.03,-.52],[.04,-.58],[.012,-.59]];Me.pw=.07,Me.sweep(R.map(([G,W])=>({o:ne(0,W,0),x:ne(1,0,0),y:ne(0,0,1),s:G/.05})),nc(.05,9),3)}let V=Me.build();{let R=V.attributes.uv;for(let G=0;G<R.count;G++)R.setY(G,R.getY(G)*3)}let Ee=[];for(let R of[1,-1])for(let G of[-2.35,-1.2,0,1.55,2.6]){let W=yt(G+(ii()-.5)*.3,.035,-.035),re=Yr(dl(W.z,.5),gl(dl(W.z,.5),W.y-.36)),oe=Math.atan2(re.p.x+.06-W.x,.36);W.x*=R,Ee.push({p:W,sg:R,rest:oe*R,ph:ii()*6.28,yaw:(ii()-.5)*.8}),Di(y,W.clone().add(ne(0,.012,0)),ne(0,0,1),.022,.006,8)}let fe=new fs(V,d,Ee.length);fe.castShadow=fe.receiveShadow=!0,fe.frustumCulled=!1,i.add(fe);let Ie=-Ba(0)-.125,A=-Ba(.9)-.125,M=-Math.atan2(Ie-A,.9),z=new un;z.position.set(0,0,Ie),z.rotation.x=M;let de=new un;z.add(de),i.add(z);{let R=new fi("paint"),G=new fi("iron"),W=ge=>ge<.55?qt(.58,.36,Os(-.55,.55,ge)):qt(.36,.13,Os(.55,.8,ge));for(let[ge,We]of[[0,.5],[.5,1]]){let ft=[];for(let xt=0;xt<=12;xt++){let St=qt(-.56,1.09,xt/12),Wt=W(St);ft.push({o:ne(0,St,-.02-Wt*(ge+We)/2),x:ne(1,0,0),y:ne(0,0,1),sy:Wt*(We-ge)/.25})}R.piece(),R.tintFn=(xt,St)=>St>.72?[ni,.45]:St>.5?[T0,.4]:[A0,.6],R.sweep(ft,br(.05,.25,.008),3)}R.tintFn=null;let re=new fi("wood"),oe=S0([ne(0,1,-.16),ne(0,1.005,.25),ne(0,1.02,.7),ne(0,1.06,1.12)],10);re.piece(.2),re.sweep(ml(oe).map((ge,We)=>(ge.s=qt(1,.6,We/10),ge)),br(.055,.055,.018),3),de.add(p(re,l));for(let ge of[.12,.62]){for(let ft of[1,-1]){let xt=new $e().makeTranslation(ft*.029,ge,-.13);G.add(new Qi(.007,.05,.3),xt,.6,.15)}let We=new $e().makeTranslation(0,ge,.025);G.add(new Sa(.014,.014,.11,8),We,.3,.3)}{let ge=new $e().makeTranslation(0,1,-.07);G.add(new Qi(.075,.03,.02),ge,.3,.1)}let me=new kt(R.build(),c),ke=new kt(G.build(),h);de.add(me,ke)}for(let R of[.12,.62]){let G=new $e().makeTranslation(0,R*di(M),Ie+R*_t(M)+.09);y.add(new Qi(.125,.045,.2),G,.5,.15)}let $=new un;$.position.set(0,0,cn),i.add($);let xe=new fi("wood"),De=new fi("rope"),le=new fi("plain"),ue=R=>.062*qt(.62,1,Os(-.05,.3,R)*(1-.45*Os(.4,1.05,R)));{let G=[],W=[];for(let ke=0;ke<=26;ke++){let ge=qt(-.045,1.05,ke/26);G.push(pl(ge)),W.push(ue(ge)/.062)}let re=ml(G,ne(1,0,0));re.forEach((ke,ge)=>{ke.s=W[ge]}),xe.piece(.39),xe.sweep(re,nc(.062,10),3);let oe=460,me=[];for(let ke=0;ke<=oe;ke++){let ge=qt(-.012,1.012,ke/oe),We=ke/10*2*jt,ft=pl(ge),xt=ue(ge)+.012;me.push(ft.addScaledVector(P0,di(We)*xt).add(ne(_t(We)*xt,0,0)))}Kr(De,me,.0095,5)}{let G=[];for(let ge=0;ge<=12;ge++)G.push(tc(qt(-.05,1.07,ge/12)).add(ne(0,-.03*_t(ge/12*jt),0)));xe.piece(.3),xe.sweep(ml(G,ne(1,0,0)).map((ge,We)=>(ge.s=qt(.8,1,_t(We/12*jt)),ge)),nc(.05,10),3);let W=[],re=[];for(let ge=0;ge<=30;ge++){let We=qt(.07,.86,ge/30);W.push(tc(We).add(ne(-.082,.028-.03*_t(qt(.07,.86,ge/30)*jt)+.006*_t(ge*2.1),0))),re.push((.8+.25*_t(ge*1.9)*_t(ge*.7))*Os(0,2,ge)*Os(30,28,ge)+.25)}let oe=ml(W,ne(1,0,0));oe.forEach((ge,We)=>{ge.s=re[We],ge.sx=re[We]*1.25}),le.pw=1,le.sweep(oe,nc(.046,9),3);let me=260,ke=[];for(let ge=0;ge<=me;ge++){let We=qt(-.01,1.02,ge/me),ft=ge/10*2*jt,xt=tc(We).add(ne(0,-.03*_t(vr(We,0,1)*jt),0)),St=Os(.05,.09,We)*Os(.88,.84,We);ke.push(xt.add(ne(-.045*St+_t(ft)*(.062+.058*St),di(ft)*(.064+.012*St)+.012*St,0)))}Kr(De,ke,.0085,5)}let Ce=pl(.31),D=tc(.277);for(let[R,G]of[[Ce,0],[Ce,.035],[D,0],[D,.03]])Di(De,ne(.07,R.y+G-.03,0),ne(.05,1,.08*(G?1:-1)),.185,.011,16);X(De,[Ce.clone().add(ne(0,.05,0)),ne(.05,Bs-.18,-.115)],.01);for(let R=0;R<3;R++)Di(De,Ce.clone().add(ne(0,0,(R-1)*.022)),R0,ue(.31)+.02,.011,12);$.add(p(xe,l),p(De,f),p(le,g));let ee=72,ie=44,Te=(ee+1)*(ie+1),Se=new Float32Array(Te*3),Be=new Float32Array(Te*3),ht=new Float32Array(Te*2),At=new Float32Array(Te),Ne=new Float32Array(Te),pt=new Float32Array(Te),Tt=new Float32Array(Te),Xe=new Float32Array(Te),Kt=new Float32Array(Te),An=new Float32Array(Te),rs=new Float32Array(Te),Ya=new Float32Array(Te);{let R=W=>qt(Zr.z,$r.z,vr((W-Zr.y)/($r.y-Zr.y),0,1)),G=W=>W>=_r.y?qt(_r.z,$r.z,(W-_r.y)/($r.y-_r.y)):qt(Jr.z,_r.z,vr((W-Jr.y)/(_r.y-Jr.y),0,1));for(let W=0;W<=ie;W++)for(let re=0;re<=ee;re++){let oe=re/ee,me=W/ie,ke=W*(ee+1)+re,ge=D0(oe),We=I0(oe),ft=qt(ge.y,We.y,me),xt=qt(ge.z,We.z,me);Se[ke*3]=sc,Se[ke*3+1]=ft,Se[ke*3+2]=xt,ht[ke*2]=(xt-Ln.z0)/(Ln.z1-Ln.z0),ht[ke*2+1]=(ft-Ln.y0)/(Ln.y1-Ln.y0);let St=G(ft),Wt=R(ft),Ut=Sn(St-Wt,.01),mt=vr((St-xt)/Ut,0,1),Cn=vr((ft-Zr.y)/($r.y-Zr.y),0,1),an=Os(0,.2,me),hn=pi(_t(jt*me),.5),ai=dn(1,(1-me)/.05);At[ke]=an*ai*(.115*Ut*_t(jt*pi(mt,.72))+.42*pi(mt,1.6)*pi(_t(jt*Cn),.8)),Ne[ke]=.016*(_n(_t(jt*(xt-Ln.z0)/.36))-.64)*an*ai*dn(1,mt*8),pt[ke]=hn*(.07+.06*mt)*_t(xt*5.2+.9*_t(ft*.7))*dn(1,mt*6),Ya[ke]=xt*1.7+ft*.35;let Cr=ft-Jr.y,ys=Jr.z-xt,Yi=Math.hypot(Cr,ys),Pr=Math.atan2(Cr,ys+.3);Tt[ke]=.02*_t(Pr*31+1.3*_t(Pr*7))*dn(Yi*.6,1)*Math.exp(-Yi/1.7)*hn*dn(1,mt*5+me*3),Xe[ke]=mt*mt*an*ai,Kt[ke]=15*Cn+2.4*mt,An[ke]=_t(jt*me)*an*dn(1,mt*5),rs[ke]=ft<Bs-.3&&_n(xt)<.5?.128-xt*xt*3.2:-1e9}}let Ja=[];for(let R=0;R<ie;R++)for(let G=0;G<ee;G++){let W=R*(ee+1)+G,re=W+1,oe=W+ee+2,me=W+ee+1;Ja.push(W,me,re,re,me,oe)}let Vs=new Jt,Za=new zt(Se,3),$a=new zt(Be,3);Za.setUsage(pr),$a.setUsage(pr),Vs.setAttribute("position",Za),Vs.setAttribute("normal",$a),Vs.setAttribute("uv",new zt(ht,2)),Vs.setIndex(Ja),Vs.boundingSphere=new In(ne(0,5.7,-1.1),6.5),Vs.boundingBox=new Mi(ne(-2,1.2,-4.3),ne(2,10.1,2));let as=new kt(Vs,x);as.castShadow=as.receiveShadow=!0,$.add(as);let Ws=[];for(let R of[.15,.31])for(let G=5;G<ee;G+=5){let W=G/ee,re=Math.round(R*(1-.35*W)*ie);Ws.push(re*(ee+1)+G)}let fc=new fi("rope");for(let R of[1,-1])Kr(fc,[ne(R*.008,.01,0),ne(R*.016,-.08,.004),ne(R*.011,-.2,-.006*R)],.006,4,2);let qs=new fs(fc.build(),f,Ws.length);qs.frustumCulled=!1,qs.castShadow=!0,$.add(qs);{let R=new $e;for(let G=0;G<Ws.length;G++)qs.setMatrixAt(G,R)}function Qa(R,G,W){let re=_n(G),oe=1-re,me=.45+.55*re,ke=9.5*R,ge=5.3*R,We=.9*R,ft=W*.17,xt=W*.05+.01*re,St=oe*.05;for(let mt=0,Cn=0;mt<Te;mt++,Cn+=3){let an=sc+G*(At[mt]+Ne[mt])+oe*pt[mt]+me*Tt[mt]+ft*Xe[mt]*_t(Kt[mt]-ke)+(xt*_t(Ya[mt]*2.1-ge)+St*_t(Ya[mt]*.6+We))*An[mt],hn=rs[mt];an<hn&&(an=hn),Se[Cn]=an}let Wt=ee+1;for(let mt=0;mt<=ie;mt++){let Cn=mt>0?mt-1:0,an=mt<ie?mt+1:ie;for(let hn=0;hn<=ee;hn++){let ai=hn>0?hn-1:0,Cr=hn<ee?hn+1:ee,ys=(mt*Wt+ai)*3,Yi=(mt*Wt+Cr)*3,Pr=(Cn*Wt+hn)*3,Ir=(an*Wt+hn)*3,Ys=(mt*Wt+hn)*3,la=Se[Yi]-Se[ys],no=Se[Yi+1]-Se[ys+1],Nl=Se[Yi+2]-Se[ys+2],Ul=Se[Ir]-Se[Pr],Ol=Se[Ir+1]-Se[Pr+1],Ms=Se[Ir+2]-Se[Pr+2],io=Ol*Nl-Ms*no,so=Ms*la-Ul*Nl,ro=Ul*no-Ol*la,sf=1/Gu(io*io+so*so+ro*ro);Be[Ys]=io*sf,Be[Ys+1]=so*sf,Be[Ys+2]=ro*sf}}Za.needsUpdate=!0,$a.needsUpdate=!0;let Ut=qs.instanceMatrix.array;for(let mt=0;mt<Ws.length;mt++){let Cn=Ws[mt]*3;Ut[mt*16+12]=Se[Cn],Ut[mt*16+13]=Se[Cn+1],Ut[mt*16+14]=Se[Cn+2]}qs.instanceMatrix.needsUpdate=!0}let eo=[{a:tc(1.045).add(ne(0,-.05,0)),b:C.clone().add(ne(0,.05,0)),r:.011,sag:.03,slack:.1},{a:pl(-.035),b:I.clone().add(ne(0,-.02,-.05)),r:.01,sag:.02,slack:.03},{a:tc(-.04).add(ne(0,-.04,0)),b:pe.clone().add(ne(0,.05,0)),r:.01,sag:.015,slack:.03},{a:pl(.9),b:Fe.clone(),r:.008,sag:.025,slack:.05}],Xs=12,Gn=6,dc=eo.length*(Xs+1)*(Gn+1),Vn=new Float32Array(dc*3),_s=new Float32Array(dc*3),pc=new Float32Array(dc*2),ki=[];eo.forEach((R,G)=>{let W=G*(Xs+1)*(Gn+1);for(let re=0;re<=Xs;re++)for(let oe=0;oe<=Gn;oe++){let me=W+re*(Gn+1)+oe;pc[me*2]=re*9,pc[me*2+1]=oe/Gn,re<Xs&&oe<Gn&&ki.push(me,me+Gn+1,me+1,me+1,me+Gn+1,me+Gn+2)}});let js=new Jt,to=new zt(Vn,3),E=new zt(_s,3);to.setUsage(pr),E.setUsage(pr),js.setAttribute("position",to),js.setAttribute("normal",E),js.setAttribute("uv",new zt(pc,2)),js.setIndex(ki),js.boundingSphere=new In(ne(0,5,0),12);let B=new kt(js,f);B.castShadow=!0,B.frustumCulled=!1,i.add(B);let se=[],j=[];for(let R=0;R<=Gn;R++)se.push(di(R/Gn*2*jt)),j.push(_t(R/Gn*2*jt));function J(R,G){let W=di(R),re=_t(R),oe=0;for(let me of eo){let ke=me.a.x*W-me.a.z*re,ge=me.a.y,We=me.a.x*re+me.a.z*W+cn,ft=me.b.x-ke,xt=me.b.y-ge,St=me.b.z-We,Wt=Gu(ft*ft+xt*xt+St*St),Ut=Wt*(me.sag+me.slack*(1-_n(G))),mt=Gu(ft*ft+St*St)+1e-4,Cn=-St/mt,an=ft/mt;mt<.02&&(Cn=1,an=0);for(let hn=0;hn<=Xs;hn++){let ai=hn/Xs,Cr=4*ai*(1-ai),ys=ke+ft*ai,Yi=ge+xt*ai-Ut*Cr,Pr=We+St*ai,Ir=ft,Ys=xt-Ut*4*(1-2*ai),la=St,no=1/Gu(Ir*Ir+Ys*Ys+la*la);Ir*=no,Ys*=no,la*=no;let Nl=an*Ys,Ul=Cn*la-an*Ir,Ol=-Cn*Ys;for(let Ms=0;Ms<=Gn;Ms++,oe+=3){let io=Cn*se[Ms]+Nl*j[Ms],so=Ul*j[Ms],ro=an*se[Ms]+Ol*j[Ms];Vn[oe]=ys+io*me.r,Vn[oe+1]=Yi+so*me.r,Vn[oe+2]=Pr+ro*me.r,_s[oe]=io,_s[oe+1]=so,_s[oe+2]=ro}}}to.needsUpdate=!0,E.needsUpdate=!0}let Ge=(R,G,W,re,oe=0,me=1)=>{let ke=C0(R);return ke.position.set(G,W,re),ke.rotation.y=oe,ke.scale.setScalar(me),i.add(ke),ke};Ge(n,-.36,K,.15,jt/2+.08,.8),Ge(t,.38,K,-1.45,.7,.9),Ge(a,-.34,K,-.45,1.1,.85),Ge(r,.34,N(-3)+.002,-3,.5,.85);let Qe=new un;Qe.position.copy(Le).add(ne(0,-.012,0)),i.add(Qe);{let R=C0(s);R.scale.setScalar(.72),R.position.y=-.52*.72-.035,Qe.add(R);let G=new fi("iron");Di(G,ne(0,-.02,0),ne(0,0,1),.02,.005,8);let W=p(G,h);Qe.add(W);let re=new kt(new Rs(.022,8,6),new ei({color:0,emissive:new at(1,.55,.16),emissiveIntensity:5}));re.scale.y=1.6,re.position.y=-.035-.52*.72+.16,Qe.add(re)}let ze=XM(e);ze.group.scale.setScalar(1.12);let je=ne(-.16,He(3.2)+.002,3.2);ze.group.position.copy(je),i.add(ze.group);let ct=new fi("plain");ct.grid(61,2,(R,G,W)=>{let re=qt(-.992,.992,R/60),oe=w0(re,Xi(re)-.235,xr*.5);W.x=(G?1:-1)*oe.x,W.y=oe.y,W.z=oe.z,W.nx=0,W.ny=1,W.nz=0,W.al=oe.z,W.ac=G});let vt=new kt(ct.build(),new Ci({colorWrite:!1}));vt.name="waterMask",vt.renderOrder=900,vt.userData.noShadow=!0,i.add(vt);let Ct=(R,G,W)=>{let re=p(R,G);return re.name=W,i.add(re),re};Ct(b,c,"hull"),Ct(y,h,"iron"),Ct(_,f,"rope"),Ct(S,d,"lanyards");let st=new $e,Ft=new sn,xn=new Vi,Qt=ne(1,1,1),Vt=null,Rn=0;function rt(R,G){let W=G.t||0,re=G.boom||0,oe=G.heel||0,me=R>0?dn(1,R*5):1;Vt===null?(Vt=G.fill??.8,Rn=G.luff||0):(Vt+=((G.fill??.8)-Vt)*me,Rn+=((G.luff||0)-Rn)*me),$.rotation.y=-re,de.rotation.y=-(G.rudder||0),Qa(W,Vt,Rn),J(re,Vt);for(let ke=0;ke<Ee.length;ke++){let ge=Ee[ke],We=ge.rest+.035*_t(W*1.25+ge.ph)*(.5+dn(1,(G.speed||0)*.3))-oe;We=ge.sg>0?Sn(We,ge.rest-.01):dn(We,ge.rest+.01),xn.set(.05*_t(W*.9+ge.ph*2),ge.yaw,We,"ZXY"),st.compose(ge.p,Ft.setFromEuler(xn),Qt),fe.setMatrixAt(ke,st)}fe.instanceMatrix.needsUpdate=!0,Qe.rotation.set(.05*_t(W*1.1+1)+.02*_t(W*2.7),0,.06*_t(W*.83)-oe*.9),ze.update(R,W)}let On=0;{let R=[Jr,Zr,$r,_r];for(let G=0;G<4;G++){let W=R[G],re=R[(G+1)%4];On+=W.z*re.y-re.z*W.y}On=_n(On)/2}let Xt={length:ic(O)+.2+Ba(k)+.12,beam:Og*2*1.06+.03,draft:-Bg+.125,mastHeight:Bs,sailArea:+On.toFixed(1)},Ks={helm:ne(-.42,N(-2.78)+.78,-2.78),bow:je.clone(),mastTop:ne(0,Bs,cn)};i.traverse(R=>{R.isMesh&&R.material&&!R.material.transparent&&R!==vt&&(R.castShadow=!0,R.receiveShadow=!0)}),rt(0,{t:0,boom:0,fill:.8,luff:0,rudder:0,speed:0,heel:0}),Vt=null;{let R=ki[0],G=ki[1],W=ki[2],re=ne(Vn[G*3]-Vn[R*3],Vn[G*3+1]-Vn[R*3+1],Vn[G*3+2]-Vn[R*3+2]),oe=ne(Vn[W*3]-Vn[R*3],Vn[W*3+1]-Vn[R*3+1],Vn[W*3+2]-Vn[R*3+2]);if(re.cross(oe).dot(ne(_s[R*3],_s[R*3+1],_s[R*3+2]))<0){for(let me=0;me<ki.length;me+=3){let ke=ki[me+1];ki[me+1]=ki[me+2],ki[me+2]=ke}js.setIndex(ki)}}return{group:i,dims:Xt,anchors:Ks,update:rt,waterMask:vt,_cat:ze}}function XM(i){let e=new un,t=new un;e.add(t);let s=C0(i).children[0],r=s.geometry,a=s.material,o=1.55,c=r.attributes.position,l=r.attributes.normal;for(let V=0;V<c.count;V++)c.setXYZ(V,c.getX(V)*o*.94,c.getY(V)*o,c.getZ(V)*o);r.computeBoundingBox();let h={uHead:{value:new Pt(0,0,0,0)}},u=[-.005,.25,.04],f=.215,d=.275,m=.385,x=.44,g=new jn({color:new at(.007,.007,.008),normalMap:a.normalMap,normalScale:new ut(.55,.55),roughness:.72,metalness:0,sheen:1,sheenRoughness:.5,sheenColor:new at(.06,.063,.075)});Ug(g,"boatcat",V=>{V.uniforms.uHead=h.uHead;let Ee=`uniform vec4 uHead;
      vec3 catTurn(vec3 p, float w){ vec3 c = vec3(${u.map(fe=>fe.toFixed(3)).join(",")}); vec3 d = p - c; float a = uHead.x * w, cs = cos(a), sn = sin(a); float b = uHead.y * w, cb = cos(b), sb = sin(b); d = vec3(d.x, d.y * cb - d.z * sb, d.y * sb + d.z * cb);
        d = vec3(d.x * cs + d.z * sn, d.y, -d.x * sn + d.z * cs); return d + c; }`;V.vertexShader=V.vertexShader.replace("#include <common>",`#include <common>
`+Ee).replace("#include <beginnormal_vertex>",`#include <beginnormal_vertex>
        float cw = smoothstep(${f.toFixed(3)}, ${d.toFixed(3)}, position.y); vec3 cnk = vec3(${u.map(fe=>fe.toFixed(3)).join(",")}); objectNormal = catTurn(objectNormal + cnk, cw) - cnk;`).replace("#include <begin_vertex>",`#include <begin_vertex>
        float ce = smoothstep(${m.toFixed(3)}, ${x.toFixed(3)}, position.y); transformed.x += ce * uHead.z * sign(position.x) * 0.5; transformed.z -= ce * abs(uHead.z) * 0.6; transformed.y -= ce * abs(uHead.z) * 0.25;
        transformed = catTurn(transformed, cw);`)});let p=new kt(r,g);p.castShadow=p.receiveShadow=!0,t.add(p);let b=new un;b.position.set(...u),t.add(b);let y=b;b.rotation.order="YXZ";let _=new Rs(1,18,12);{let V=_.attributes.position,Ee=_.attributes.uv;for(let fe=0;fe<V.count;fe++)Ee.setXY(fe,V.getX(fe)*.5+.5,V.getY(fe)*.5+.5)}let S=qM(),T=new jn({map:S,emissiveMap:S,emissive:new at(1,1,1),emissiveIntensity:.42,roughness:.12,clearcoat:1,clearcoatRoughness:.05}),v={r:.0215,yaw:-.58,p:[[-.0335,.3315,.1215],[.0115,.331,.1455]]},w=[];v.p.forEach((V,Ee)=>{let fe=new kt(_,T);fe.scale.set(v.r,v.r,v.r*.42),fe.position.set(V[0]-u[0],V[1]-u[1],V[2]-u[2]),fe.rotation.order="YXZ",fe.rotation.set(.16,v.yaw+(Ee?.28:-.42),0),fe.castShadow=!1,y.add(fe),w.push(fe)});let F=16,P=7,O=(F+1)*(P+1),k=new Float32Array(O*3),Y=new Float32Array(O*3),L=new Float32Array(O*2),H=[];for(let V=0;V<=F;V++)for(let Ee=0;Ee<=P;Ee++){let fe=V*(P+1)+Ee;L[fe*2]=.5+.02*V/F,L[fe*2+1]=.5+.02*Ee/P,V<F&&Ee<P&&H.push(fe,fe+1,fe+P+1,fe+1,fe+P+2,fe+P+1)}let Q=new Jt,Z=new zt(k,3),ye=new zt(Y,3);Q.setAttribute("position",Z),Q.setAttribute("normal",ye),Q.setAttribute("uv",new zt(L,2)),Q.setIndex(H),Q.boundingSphere=new In(ne(0,.1,0),.6);let q=new jn({color:g.color,roughness:.55,sheen:1,sheenRoughness:.42,sheenColor:g.sheenColor}),ae=new kt(Q,q);ae.castShadow=ae.receiveShadow=!0,ae.frustumCulled=!1,t.add(ae);let be=[ne(0,.06,-.13),ne(.06,.035,-.2),ne(.14,.026,-.17),ne(.175,.024,-.07),ne(.165,.022,.04),ne(.12,.02,.12)],He=new Oo(be),et=He.getPoints(F),te=ne(),Ae=ne(),ve=ne(),Ye=ne(),N=ne(0,1,0);function K(V,Ee){for(let fe=0;fe<=F;fe++){let Ie=fe/F,A=Ie*Ie;te.copy(et[fe]);let M=_t(V*1.4-Ie*3.2)*.022*A+Ee*_t(Ie*4-V*9)*.05*A;te.x+=M*.6,te.z+=M,te.y+=_n(Ee)*.05*A*A+Sn(0,_t(V*.7-Ie*2))*.012*A,Ae.copy(et[dn(fe+1,F)]).sub(et[Sn(fe-1,0)]).normalize(),ve.crossVectors(N,Ae).normalize(),Ye.crossVectors(Ae,ve);let z=.027*(1-.5*Ie)*(fe===F?.45:1);for(let de=0;de<=P;de++){let $=de/P*2*jt,xe=(fe*(P+1)+de)*3,De=ve.x*di($)+Ye.x*_t($),le=ve.y*di($)+Ye.y*_t($),ue=ve.z*di($)+Ye.z*_t($);k[xe]=te.x+De*z,k[xe+1]=te.y+le*z,k[xe+2]=te.z+ue*z,Y[xe]=De,Y[xe+1]=le,Y[xe+2]=ue}}Z.needsUpdate=!0,ye.needsUpdate=!0}let ce=xl(4242),he=-2.3,we=he,Je=he,Ue=-.26,it=-.26,Ze=0,Oe=.05,lt=2,ot=14,yt=3,X=0,I=6,pe=0,C=4,Fe=0,Le=-1;t.rotation.y=we;function Me(V,Ee){(Le<0||Ee<Le)&&(Le=Ee),Ee>lt&&(lt=Ee+2.2+ce()*5.5,it=ce()<.5?-.26+(ce()-.5)*.3:qt(-.45,.95,ce()),Oe=-.05+ce()*.22),Ee>ot&&(ot=Ee+16+ce()*22,Je=[he,he,-jt*.5,.3,-.4,jt*.9][ce()*6|0]+(ce()-.5)*.3),Ee>yt&&(yt=Ee+2.5+ce()*6,X=(ce()<.5?1:-1)*.25),Ee>I&&(I=Ee+5+ce()*9,pe=1),Ee>C&&(C=Ee+2.5+ce()*5,Fe=.16);let fe=dn(1,V*2.6);Ue+=(it-Ue)*fe,Ze+=(Oe-Ze)*fe,we+=(Je-we)*dn(1,V*1.3),X=_n(X)>.001?X*Math.exp(-V*9):0,pe*=Math.exp(-V*2.2),Fe=Sn(0,Fe-V),t.rotation.y=we,h.uHead.value.set(Ue,Ze,X*.02,0),b.rotation.set(Ze,Ue,0);let Ie=1+.012*_t(Ee*2.1);p.scale.set(Ie,1+.004*_t(Ee*2.1),1+.5*(Ie-1));let A=Fe>0?Sn(.08,_n(Fe-.08)/.08):1;for(let M of w)M.scale.y=v.r*A;K(Ee,pe),Le=Ee}return{group:e,update:Me,body:t,dbg:(V,Ee)=>{Je=we=V,it=Ue=Ee,lt=ot=1e9}}}var ps=Math.PI*2,Li=(i,e,t)=>i<e?e:i>t?t:i,mi=i=>i<0?0:i>1?1:i,$n=(i,e)=>typeof i=="number"&&isFinite(i)?i:e,Ha=i=>440*Math.pow(2,(i-69)/12),zg=i=>(i=mi(i),i*i*(3-2*i));function vl(i){return i|=0,function(){i=i+1831565813|0;let e=Math.imul(i^i>>>15,1|i);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296}}function jM(i){let e=2166136261;for(let t=0;t<i.length;t++)e^=i.charCodeAt(t),e=Math.imul(e,16777619);return e|0}function Hg(i,e){let t=Math.imul(i^e,2654435761);return t^=t>>>15,t=Math.imul(t,2246822507),t^=t>>>13,(t>>>0)/4294967296}function _l(i,e){let t=Math.floor(i),n=i-t,s=n*n*(3-2*n);return Hg(t,e)*(1-s)+Hg(t+1,e)*s}function $t(i,e){let t=new Float32Array(i);for(let n=0;n<i;n++)t[n]=e()*2-1;return t}function Gg(i,e){let t=new Float32Array(i),n=0,s=0,r=0,a=0,o=0,c=0,l=0;for(let h=0;h<i;h++){let u=e()*2-1;n=.99886*n+u*.0555179,s=.99332*s+u*.0750759,r=.969*r+u*.153852,a=.8665*a+u*.3104856,o=.55*o+u*.5329522,c=-.7616*c-u*.016898,t[h]=(n+s+r+a+o+c+l+u*.5362)*.11,l=u*.115926}return t}var Jn=0,wn=1,Ga=2;function Et(i,e,t,n,s,r){let a=i.length,o=new Float32Array(a),c=1/s,l=n/t,h=0,u=0,f=0,d=0,m=0;for(let x=0;x<a;x++){if((x&31)===0){let y=Math.min(l===1?t:t*Math.pow(l,x/a),r*.45),_=Math.tan(Math.PI*y/r);f=1/(1+_*(_+c)),d=_*f,m=_*d}let g=i[x]-u,p=f*h+d*g,b=u+d*h+m*g;h=2*p-h,u=2*b-u,o[x]=e===Jn?b:e===wn?c*p:i[x]-c*p-b}return o}function zn(i,e=.9){let t=0,n=0,s=i.length;for(let r=0;r<s;r++)n+=i[r];n/=s;for(let r=0;r<s;r++){i[r]-=n;let a=Math.abs(i[r]);a>t&&(t=a)}if(t>1e-9){let r=e/t;for(let a=0;a<s;a++)i[a]*=r}return i}function rc(i,e,t=.9){let n=0;for(let s of[i,e]){let r=0;for(let a=0;a<s.length;a++)r+=s[a];r/=s.length;for(let a=0;a<s.length;a++){s[a]-=r;let o=Math.abs(s[a]);o>n&&(n=o)}}if(n>1e-9){let s=t/n;for(let r of[i,e])for(let a=0;a<r.length;a++)r[a]*=s}}function En(i,e,t=.002,n=.03){let s=Math.min(i.length>>1,t*e|0),r=Math.min(i.length>>1,n*e|0),a=i.length;for(let o=0;o<s;o++)i[o]*=o/s;for(let o=0;o<r;o++)i[a-1-o]*=o/r;return i}function za(i,e){let t=i.length-e,n=new Float32Array(e);for(let s=0;s<e;s++)n[s]=i[s];for(let s=0;s<t;s++){let r=s/t;n[s]=i[s]*Math.sin(r*Math.PI*.5)+i[e+s]*Math.cos(r*Math.PI*.5)}return n}function ln(i,e,t,n,s,r,a,o,c){let l=Math.min(t.length-n,(r+a*7)*o|0),h=Math.max(1,r*o|0),u=i.length;for(let f=0;f<l;f++){let d=f<h?f/h:Math.exp(-(f-h)/(a*o)),m=e+f;if(m>=u){if(!c)break;m%=u}i[m]+=t[n+f]*d*s}}function yn(i,e,t,n,s,r,a=.002){let o=Math.min(i.length-e,s*8*r|0);if(o<=0)return;let c=ps*t/r,l=Math.exp(-1/(s*r)),h=2*l*Math.cos(c),u=l*l,f=Math.max(1,a*r|0),d=0,m=-Math.sin(c)/l;for(let x=0;x<o;x++){let g=h*d-u*m;m=d,d=g,i[e+x]+=g*n*(x<f?x/f:1)}}function Fi(i,e,t,n,s,r,a,o){let c=s*7*a|0,l=i.length,h=Math.max(8,a*.0015|0),u=0;for(let f=0;f<c;f++){let d=f/a,m=Math.exp(-d/s)*(f<h?f/h:1);u+=ps*t*(1+r*d/(s*3))/a;let x=e+f;if(x>=l){if(!o)break;x%=l}i[x]+=Math.sin(u)*m*n}}function ms(i,e,t,n){let s=Math.min(t.length,i.length-e);for(let r=0;r<s;r++)i[e+r]+=t[r]*n}function KM(i,e){let t=i*8|0,n=new Float32Array(t),s=(l,h)=>l+(h-l)*e(),r=0;for(;r<8;){let l=1+(e()*e()*9|0),h=260*Math.pow(2,e()*2.4);for(let u=0;u<l;u++)Fi(n,(r+e()*.12)*i|0,h*s(.7,1.5),s(.2,1)*(h<500?1:.6),s(.007,.03),s(.05,.4),i,!0);r+=s(.01,.09)}let a=za(Et($t(t+i/2,e),wn,520,520,.9,i),t),o=za(Et($t(t+i/2,e),Jn,3,3,.7,i),t),c=0;for(let l=0;l<t;l++)c=Math.max(c,Math.abs(o[l]));for(let l=0;l<t;l++)n[l]+=a[l]*(.15+.5*Math.abs(o[l])/c)*.35;return{ch:[zn(n)]}}function YM(i,e){let t=i*5|0,n=new Float32Array(t),s=(l,h)=>l+(h-l)*e(),r=i*.3|0,a=Et($t(r*8,e),wn,1100,1100,.45,i),o=Et($t(r*8,e),Jn,170,170,.8,i),c=0;for(;c<5;){let l=e()*r*7|0,h=s(.3,1);ln(n,c*i|0,a,l,h,.002,s(.012,.04),i,!0),ln(n,c*i|0,o,l,h*2.2,.004,s(.03,.06),i,!0),e()<.6&&ln(n,(c+s(.02,.06))*i|0,a,e()*r*7|0,h*.5,.001,.008,i,!0),c+=s(.06,.2)}return{ch:[zn(n)]}}function JM(i,e){let t=i*6|0,n=[];for(let s=0;s<2;s++){let r=Et(Et($t(t+i/2,e),Ga,2400,2400,.7,i),Jn,8500,8500,.7,i),a=Et($t(t+i/2,e),Jn,7,7,.7,i),o=Et($t(t+i/2,e),Jn,.8,.8,.7,i),c=0,l=0;for(let h=0;h<a.length;h++)c=Math.max(c,Math.abs(a[h])),l=Math.max(l,Math.abs(o[h]));for(let h=0;h<r.length;h++){let u=Math.abs(a[h])/c,f=.45+.55*Math.abs(o[h])/l;r[h]*=(.12+.88*u*u)*f}n.push(za(r,t))}return rc(n[0],n[1]),{ch:n}}function ZM(i,e){let n=i*4,s=[];for(let r=0;r<2;r++){let a=new Float32Array(n);for(let o=0;o<3;o++){let c=Math.round((4300+e()*3400)*4)/4,l=Math.round((24+e()*38)*4)/4,h=Math.round((.25+e()*.6)*4)/4,u=e()*ps,f=e()*ps,d=.5+e()*.5,m=ps*c/i,x=ps*l/i,g=ps*h/i;for(let p=0;p<n;p++){let b=.5+.5*Math.sin(x*p+u),y=.5+.5*Math.sin(g*p+f);a[p]+=Math.sin(m*p)*b*b*b*y*y*d}}s.push(a)}return rc(s[0],s[1]),{ch:s}}function $M(i,e){let t=i*3.2|0,n=[],s=[[.021,.9,0],[.037,.78,1],[.058,.66,0],[.083,.6,1],[.127,.74,0],[.171,.5,1],[.236,.62,1],[.318,.52,0],[.455,.36,1],[.61,.24,0],[.83,.15,1]];for(let r=0;r<2;r++){let a=$t(t,e),o=Et(a,Jn,800,800,.7,i),c=new Float32Array(t);for(let l=0;l<t;l++){let h=l/i,u=Math.min(1,h/.14);c[l]=(o[l]*1.6*Math.exp(-h/.52)+(a[l]-o[l])*Math.exp(-h/.21))*u*u*.035}for(let[l,h,u]of s){let f=l*(r?1.013:1)*i|0,d=h*(u===r?1:.35)*(e()<.5?1:-1),m=2+(l*30|0);for(let x=-m;x<=m;x++)c[f+x]+=d*(1-Math.abs(x)/(m+1))/(m+1)}n.push(En(c,i,0,.2))}return{ch:n,raw:!0}}function QM(i,e){let t=i*.45|0,n=[];for(let s=0;s<2;s++){let r=Et($t(t,e),Ga,500,500,.7,i),a=new Float32Array(t);for(let o=0;o<t;o++){let c=o/i;a[o]=r[o]*Math.exp(-c/.055)*.03}for(let[o,c]of[[.006,.5],[.015,.3],[.029,.2],[.052,.1]]){let l=o*(s?1.1:1)*i|0;a[l]+=c,a[l+1]+=c*.5}n.push(En(a,i,0,.05))}return{ch:n,raw:!0}}function eS(i,e){let t=(c,l)=>c+(l-c)*e(),n=i*.8|0,s=new Float32Array(n),r=Et($t(n,e),wn,t(700,1500),t(240,480),1.1,i);ln(s,0,r,0,1,t(.03,.09),t(.07,.17),i);let a=Et($t(n,e),wn,t(1400,2600),t(500,900),.9,i);ln(s,t(.05,.16)*i|0,a,0,t(.2,.6),.012,t(.03,.07),i);let o=2+(e()*5|0);for(let c=0;c<o;c++)Fi(s,t(.04,.4)*i|0,t(280,900),t(.08,.3),t(.01,.03),t(.1,.4),i);return{ch:[En(zn(Et(s,Jn,3800,3800,.7,i)),i)]}}function tS(i,e){let t=(a,o)=>a+(o-a)*e(),n=i*.55|0,s=new Float32Array(n),r=t(92,140);return yn(s,0,r,1,t(.05,.08),i,.004),yn(s,0,r*t(2.2,2.5),.45,.035,i,.003),yn(s,0,r*t(3.7,4.3),.2,.02,i),ln(s,0,Et($t(2400,e),Jn,500,500,.7,i),0,.5,.003,.012,i),Fi(s,t(.03,.08)*i|0,t(210,320),.35,.03,.3,i),{ch:[En(zn(s),i)]}}function nS(i,e){let t=(o,c)=>o+(c-o)*e(),n=i*1.3|0,s=new Float32Array(n),r=12+(e()*18|0),a=.01;for(let o=0;o<r&&(Fi(s,a*i|0,t(1300,4200),t(.2,1),t(.005,.016),t(.1,.5),i),a+=t(.01,.09),!(a>1.15));o++);return{ch:[En(zn(s),i)]}}function iS(i,e){let t=(a,o)=>a+(o-a)*e(),n=i*.4|0,s=new Float32Array(n),r=t(1100,2500);return Fi(s,0,r,1,t(.02,.035),.3,i),ln(s,0,Et($t(600,e),Ga,3e3,3e3,.7,i),0,.25,5e-4,.002,i),e()<.4&&Fi(s,t(.07,.16)*i|0,r*t(1.1,1.5),.4,.015,.3,i),{ch:[En(zn(s),i)]}}function Xg(i,e,t){let n=(h,u)=>h+(u-h)*e(),s=i*t.dur|0,r=new Float32Array(s),a=.01,o=!0,c=n(.08,.35);for(;a<t.dur-.05;){let h=a/t.dur,u=t.r0*Math.pow(t.r1/t.r0,h)*n(.8,1.25);if(o){let f=a*i|0,d=n(.4,1)*Math.sin(Math.PI*Math.min(1,h*1.05))**.5,m=12+(e()*40|0);for(let x=0;x<m&&f+x<s;x++)r[f+x]+=(e()*2-1)*d*(1-x/m)}a+=1/u,c-=1/u,c<=0&&(o=!o,c=o?n(.08,.4):n(.02,.12)*(t.gaps||1))}let l=new Float32Array(s);return t.modes.forEach((h,u)=>ms(l,0,Et(r,wn,h,h*(t.bend||1),t.q[u],i),t.g[u]*t.q[u])),En(zn(l),i,.004,.05)}function jg(i,e){let t=(r,a)=>r+(a-r)*e(),n=t(190,420),s=e()<.5;return{ch:[Xg(i,e,{dur:t(.45,1.1),r0:s?t(18,30):t(45,75),r1:s?t(45,80):t(16,28),modes:[n,n*t(2.2,2.9),n*t(4.4,6)],q:[14,10,6],g:[1,.6,.3],bend:t(.96,1.05)})]}}function Kg(i,e){let t=(s,r)=>s+(r-s)*e(),n=t(620,1050);return{ch:[Xg(i,e,{dur:t(.3,.8),r0:t(70,120),r1:t(100,190),modes:[n,n*t(1.8,2.1),n*t(3.1,3.6)],q:[16,12,7],g:[1,.5,.25],bend:t(1.02,1.12),gaps:.6})]}}function sS(i,e){let t=(a,o)=>a+(o-a)*e(),n=i*.7|0,s=new Float32Array(n),r=t(68,92);yn(s,0,r,1,.11,i,.003),yn(s,0,r*1.9,.5,.06,i,.002);for(let[a,o,c]of[[243,.6,.05],[412,.5,.035],[688,.35,.025],[1130,.2,.014]])yn(s,0,a*t(.94,1.06),o,c,i,.001);return ln(s,0,Et($t(4e3,e),Jn,2400,700,.7,i),0,.9,8e-4,.009,i),ln(s,.004*i|0,Et($t(2e3,e),wn,3200,3200,2,i),0,.25,5e-4,.004,i),Fi(s,.06*i|0,t(240,380),.18,.03,.3,i),{ch:[En(zn(s),i,5e-4,.05)]}}function rS(i,e){let t=(l,h)=>l+(h-l)*e(),n=i*.95|0,s=$t(n,e),r=0,a=0,o=new Float32Array(n);for(;r<.95;){let l=r*i|0,h=t(.3,1),u=t(.004,.012)*i|0;for(let f=0;f<u&&l+f<n;f++)o[l+f]=Math.max(o[l+f],h*(1-f/u));r+=1/t(35,95)}for(let l=0;l<n;l++){a+=.02*(o[l]-a);let h=l/n;s[l]*=(.25+a*3)*Math.min(1,h/.06)*Math.min(1,(1-h)/.3)}let c=new Float32Array(n);return ms(c,0,Et(s,wn,330,300,3,i),3),ms(c,0,Et(s,wn,880,960,3,i),2.2),ms(c,0,Et(s,wn,2100,2500,2,i),1),{ch:[En(zn(c),i,.005,.05)]}}function aS(i,e){let t=(a,o)=>a+(o-a)*e(),n=i*1.9|0,s=new Float32Array(n),r=$t(i,e);ln(s,0,Et(r,Jn,420,110,.8,i),0,3.2,.03,.15,i),ln(s,.028*i|0,Et(Et(r,Ga,800,800,.7,i),Jn,5200,2500,.7,i),0,.75,.001,.014,i),ln(s,.03*i|0,Et(r,wn,900,500,.6,i),3e3,.8,.004,.06,i);for(let[a,o]of[[.15,.5],[.27,.36],[.42,.22],[.6,.12]])ln(s,(a+t(-.02,.02))*i|0,Et(r,wn,1e3,600,.5,i),e()*2e4|0,o,.003,.03,i);return yn(s,.3*i|0,t(380,460),.3,.018,i,.001),yn(s,.33*i|0,t(700,900),.18,.012,i,.001),ms(s,.36*i|0,jg(i,e).ch[0],.42),ms(s,t(.85,1.05)*i|0,Kg(i,e).ch[0],.2),{ch:[En(zn(s),i,.002,.05)]}}function oS(i,e){let t=(m,x)=>m+(x-m)*e(),n=i*3.8|0,s=new Float32Array(n),r=$t(i/2,e),a=.03,o=1,c=.24;ln(s,0,Et(r,wn,1800,600,.8,i),0,.5,.01,.08,i);for(let m=0;m<4;m++)Fi(s,t(.02,.3)*i|0,t(500,1500),t(.1,.25),.012,.3,i);for(let m=0;m<10;m++)ln(s,a*i|0,Et(r,wn,t(800,1100),t(260,340),.8,i),0,o,.045,.05,i),ln(s,(a+.02)*i|0,Et(r,Ga,2500,1500,.7,i),5e3,o*.12,.03,.03,i),a+=c,c=Math.min(.34,c*1.05),o*=.8;let l=i*.5|0,h=new Float32Array(l),u=Et($t(l,e),wn,2e3,1600,1.2,i),f=0,d=0;for(let m=0;m<l;m++){let x=m/l,g=310-70*x+12*Math.sin(x*40);f+=ps*g/i,d+=ps*(52+14*Math.sin(x*9))/i;let p=.2+.8*Math.sin(d*.5)**4,b=0;for(let y=1;y*g<5200;y++){let _=y*g,S=(1/(1+((_-1150)/300)**2)+.7/(1+((_-2350)/500)**2)+.05)/Math.sqrt(y);b+=S*Math.sin(y*f+y*y*.3)}h[m]=(b*.3+u[m]*1.2)*p*Math.min(1,x/.06)*Math.min(1,(1-x)/.35)}return zn(h),ms(s,1.15*i|0,h,.62),ms(s,1.52*i|0,Et(h,Jn,1500,1500,.7,i),.16),{ch:[En(zn(s),i)]}}function cS(i,e){let t=(u,f)=>u+(f-u)*e(),n=t(.4,.58),s=i*n|0,r=new Float32Array(s),a=Et($t(s,e),wn,2600,2e3,1,i),o=t(440,500),c=t(610,720),l=t(380,450),h=0;for(let u=0;u<s;u++){let f=u/s,d=(f<.3?o+(c-o)*zg(f/.3):c+(l-c)*zg((f-.3)/.7))*(1+.012*Math.sin(f*n*ps*22));h+=ps*d/i;let m=f<.25?430+620*(f/.25):1050-480*((f-.25)/.75),x=f<.25?1700+1e3*(f/.25):2700-1350*((f-.25)/.75),g=0;for(let p=1;p*d<7e3;p++){let b=p*d;g+=(1/(1+((b-m)/170)**2)+.6/(1+((b-x)/300)**2)+.04)/Math.pow(p,.6)*Math.sin(p*h)}r[u]=(g+a[u]*.25)*Math.min(1,f/.16)**1.5*Math.min(1,(1-f)/.4)**1.3}return{ch:[zn(r)]}}function lS(i,e){let t=(o,c)=>o+(c-o)*e(),n=i*2.8|0,s=new Float32Array(n),r=Et($t(i,e),Jn,420,420,.7,i),a=.02;for(;a<2.7;){let o=a%1.35/1.35,c=o<.45,l=(c?1:.6)*Math.sin(Math.PI*(c?o/.45:(o-.45)/.55))**.6*Math.min(1,a/.3)*Math.min(1,(2.75-a)/.5);ln(s,a*i|0,r,e()*i*.9|0,l,.002,.007,i),yn(s,a*i|0,t(95,125),l*.25,.008,i,.001),a+=1/((c?27:23)*t(.96,1.04))}return{ch:[En(zn(s),i)]}}function hS(i,e){let t=(l,h)=>l+(h-l)*e(),n=i*11|0,s=new Float32Array(n),r=146.83*t(.995,1.005),a=[[.5,.55,5.5],[1,1,3.6],[1.19,.7,2.4],[1.5,.3,1.6],[2,.8,1.4],[2.52,.25,.9],[3.01,.3,.7],[4.1,.16,.4],[5.33,.08,.25]];for(let[l,h,u]of a)yn(s,0,r*l,h*.6,u,i,.004),yn(s,0,r*l*(1+t(.0015,.005)),h*.4,u*.9,i,.004);ln(s,0,Et($t(4e3,e),wn,1900,900,.8,i),0,.5,.001,.012,i);let o=Et(s,Jn,1900,1900,.6,i),c=new Float32Array(n);return ms(c,0,o,1),ms(c,.53*i|0,Et(o,Jn,950,950,.7,i),.36),ms(c,1.17*i|0,Et(o,Jn,650,650,.7,i),.2),{ch:[En(zn(c),i,.001,1.2)]}}function uS(i,e){let t=(a,o)=>a+(o-a)*e(),n=i*.9|0,s=new Float32Array(n);Fi(s,0,t(430,620),1,.03,.9,i),ln(s,0,Et($t(8e3,e),wn,2600,900,.8,i),0,.35,.002,.03,i);let r=.09;for(let a=0;a<5;a++)Fi(s,r*i|0,t(700,1900),t(.1,.3)*(1-a*.15),.012,.3,i),r+=t(.04,.14);return{ch:[En(zn(s),i)]}}function fS(i,e){let t=(o,c)=>o+(c-o)*e(),n=i*1.6|0,s=new Float32Array(n),r=$t(n,e);ln(s,0,Et(r,wn,3200,600,.6,i),0,1,.008,.16,i),ln(s,0,Et(r,Jn,300,120,.8,i),0,2,.006,.07,i),ln(s,.12*i|0,Et(r,Ga,3e3,5e3,.7,i),9e3,.25,.05,.2,i);let a=.05;for(;a<1.3;)Fi(s,a*i|0,t(350,2400),t(.08,.4)*(1-a/1.5),t(.008,.025),.3,i),a+=t(.01,.1)*(1+a*2);return{ch:[En(zn(s),i)]}}function dS(i,e){let t=(l,h)=>l+(h-l)*e(),n=i*2.1|0,s=new Float32Array(n),r=$t(i,e);Fi(s,0,t(380,520),.6,.025,.7,i),ln(s,0,Et(r,wn,2200,800,.8,i),0,.3,.004,.035,i);let a=i*.75|0,o=Et(r.subarray(0,a),wn,500,1300,.9,i);for(let l=0;l<a;l++){let h=l/a;s[(.1*i|0)+l]+=o[l]*Math.sin(Math.PI*h)**1.5*.55}let c=.15;for(;c<.85;)Fi(s,c*i|0,t(300,1100),t(.1,.45)*Math.sin(Math.PI*(c-.1)/.8),t(.01,.03),.3,i),c+=t(.015,.07);yn(s,.5*i|0,t(300,360),.12,.02,i,.002),c=1;for(let l=0;l<6;l++)Fi(s,c*i|0,t(1300,2900),t(.12,.3),.013,.3,i),c+=t(.07,.24);return{ch:[En(zn(s),i)]}}function pS(i,e,t,n,s,r,a,o=1){let c=[[1,1,2.3],[2,.22,1.2],[3,.1,.7],[4.24,.07,.32],[5.4,.035,.16]],l=Math.cos((r+1)*Math.PI/4),h=Math.sin((r+1)*Math.PI/4);for(let[u,f,d]of c){let m=d*o*Math.min(1,900/n+.45);yn(i,t,n*u*.9993,s*f*l,m,a,.006),yn(e,t,n*u*1.0007,s*f*h,m,a,.006)}}function mS(i,e){let t=i*9|0,n=new Float32Array(t),s=new Float32Array(t),r=[[74,0,.7,-.3],[81,.17,.8,.25],[83,.36,.85,-.15],[88,.58,1,.3],[93,.9,.55,-.05],[86,1.5,.28,.4]];for(let[a,o,c,l]of r)pS(n,s,o*i|0,Ha(a),c,l,i,1.25);for(let[a,o]of[[62,.3],[69,.22],[57,.16]])yn(n,0,Ha(a)*.999,o,2.6,i,.6),yn(s,0,Ha(a)*1.001,o,2.6,i,.6);return rc(n,s),En(n,i,.002,1),En(s,i,.002,1),{ch:[n,s]}}function gS(i,e){let t=i*5|0,n=new Float32Array(t),s=new Float32Array(t);for(let[a,o,c,l]of[[62,1,1.7,.3],[69,.55,1.5,.4],[74,.3,1.2,.5],[78,.1,.9,.6],[50,.35,1.4,.25]])yn(n,0,Ha(a)*.9988,o,c,i,l),yn(s,0,Ha(a)*1.0012,o,c,i,l);let r=Et($t(3e3,e),wn,2400,1200,.8,i);return ln(n,0,r,0,.06,.004,.02,i),ln(s,0,r,0,.06,.004,.02,i),rc(n,s),En(n,i,.002,.8),En(s,i,.002,.8),{ch:[n,s]}}function bS(i,e,t){let s=Math.max(2,Math.round(i/t-.32)),r=i*3.2|0,a=new Float32Array(r),o=new Float32Array(s),c=0,l=0,h=Li(.22+t/2500,.2,.7);for(let x=0;x<s;x++)c+=h*(e()*2-1-c),o[x]=c,l+=c;l/=s;for(let x=0;x<s;x++)o[x]=(o[x]-l)*Math.sin(Math.PI*x/s);let u=Li(3.4*Math.pow(260/t,.35),1.6,4.5),f=Math.pow(10,-3*s/(i*u)),d=0,m=0;for(let x=0;x<r;x++){let g=o[d];a[x]=g,o[d]=f*((1-.32)*g+.32*m),m=g,++d>=s&&(d=0)}return{ch:[En(zn(a),i,.003,.3)],rate:t*(s+.32)/i}}function xS(i,e,t){let n=i*3|0,s=new Float32Array(n);return yn(s,0,t,1,Li(1.3*Math.pow(330/t,.4),.6,1.8),i,.004),yn(s,0,t*2,.16,.45,i,.004),yn(s,0,t*3,.05,.25,i,.004),yn(s,0,t*5.42,.11,.05,i,.002),yn(s,0,t*8.9,.04,.02,i,.001),ln(s,0,Et($t(2e3,e),Jn,900,400,.7,i),0,.3,.002,.008,i),{ch:[En(zn(s),i,.002,.3)]}}var vS={gurgle:KM,flutter:YM,rustle:JM,insects:ZM,irCanyon:$M,irOpen:QM,lap:eS,knock:tS,trickle:nS,drip:iS,creak:jg,rope:Kg,bump:sS,scrape:rS,tack:aS,heron:oS,meow:cS,purr:lS,bell:hS,fish:uS,splash:fS,oar:dS,discover:mS,lantern:gS,harp:bS,kalimba:xS},Vg={lap:6,knock:3,trickle:4,drip:5,creak:6,rope:4,bump:3,scrape:2,tack:2,meow:4,fish:3,splash:2,oar:3},_S={wind:.25,air:.07,wash:.09,gurgle:.085,rudder:.4,whistle:.8,leaves:.2,luff:.16,breath:.3,insects:.011,lap:.15,knock:.11,trickle:.056,drip:.09,creak:.085,bird:.055,pad:.0045,pluck:.1},yS={discover:.26,lantern:.17,bump:.45,scrape:.4,tack:.42,heron:.34,cat:.15,purr:.2,bell:.32,fish:.27,splash:.36,oar:.32},L0=28,Wg=[[50,57,64],[43,55,62],[45,57,64],[48,55,64],[50,57,65],[52,59,67],[50,62,69]],qg=[57,62,64,67,69,71,74,76,79,81,83];function Yg(i={}){let e=!i.context,t=$n(i.seed,e?Math.random()*2147483647|0:20261215),n=vl(t^20973),s=vl(t^3710),r=vl(t^15450),a=(X,I)=>X+(I-X)*n(),o=(X,I)=>X+(I-X)*r(),c=i.context||null,l=48e3,h=null,u=!1,f=!1,d=1,m=1,x=new Map,g=[],p={..._S},b={...yS};if(i.mix)for(let X in i.mix)if(X in p)p[X]*=i.mix[X];else if(X==="events")for(let I in b)b[I]*=i.mix[X];else X in b&&(b[X]*=i.mix[X]);let y=0,_={persistent:0,transient:0,voices:0,peakTransient:0,dropped:0,built:0},S={lap:.6,knock:5,trickle:3,drip:1.5,bird:2.5,creak:6,pluck:10,pad:5,oar:0,sinceOar:99,ctl:1},T=0,v=0,w=0,F=.35,P=0,O=0,k=0,Y=4,L=-1,H={speed:0,wind:0,fill:0,luff:0,heelRate:0,turnRate:0,rudder:0,enclosure:0,foliage:0,sculling:0,wake:0};function Q(X,I=0,pe){let C=X+":"+I,Fe=x.get(C);if(Fe)return Fe;let Le=vS[X](l,vl(jM(C)^23063),pe),Me=c.createBuffer(Le.ch.length,Le.ch[0].length,l);return Le.ch.forEach((V,Ee)=>Me.getChannelData(Ee).set(V)),Fe={buf:Me,rate:Le.rate||1},x.set(C,Fe),_.built++,Fe}let Z=(X,I)=>Q(X,I()*(Vg[X]||1)|0),ye=X=>(_.persistent++,X),q=X=>{let I=ye(c.createGain());return I.gain.value=X,I},ae=(X,I,pe)=>{let C=ye(c.createBiquadFilter());return C.type=X,C.frequency.value=I,C.Q.value=pe,C};function be(X,I=1){let pe=ye(c.createBufferSource());return pe.buffer=X,pe.loop=!0,pe.playbackRate.value=I,pe.start(0,0),pe}function He(X){let I=c.createBuffer(X.length,X[0].length,l);return X.forEach((pe,C)=>I.getChannelData(C).set(pe)),be(I)}function et(X){let I=ye(c.createConvolver());return I.normalize=!0,I.buffer=Q(X).buf,I}function te(X,I,pe,C){let Fe=()=>{let Le=h[I]=be(Q(X).buf,pe);for(let Me of C)Le.connect(Me)};e?g.push(Fe):Fe()}function Ae(){l=c.sampleRate;let X=vl(t^30634),I=h={};I.comp=ye(c.createDynamicsCompressor()),I.pre=I.comp,I.comp.threshold.value=-16,I.comp.knee.value=12,I.comp.ratio.value=6,I.comp.attack.value=.004,I.comp.release.value=.3,I.clip=ye(c.createWaveShaper());let pe=new Float32Array(2049);for(let fe=0;fe<2049;fe++){let Ie=(fe-1024)/1024,A=Math.abs(Ie);pe[fe]=Math.sign(Ie)*(A<.6?A:.6+.29*Math.tanh((A-.6)/.29))}I.clip.curve=pe,I.master=q(d),I.comp.connect(I.clip),I.clip.connect(I.master),I.master.connect(c.destination),I.send=q(1),I.inLong=q(0),I.inShort=q(.8),I.long=et("irCanyon"),I.short=et("irOpen"),I.send.connect(I.inLong),I.inLong.connect(I.long),I.send.connect(I.inShort),I.inShort.connect(I.short),I.long.connect(I.pre),I.short.connect(I.pre),I.amb=ae("lowpass",16e3,.5),I.ambSt=q(1),I.ambMono=q(0),I.ambMono.channelCount=1,I.ambMono.channelCountMode="explicit",I.ambSend=q(.05),I.amb.connect(I.ambSt),I.amb.connect(I.ambMono),I.amb.connect(I.ambSend),I.ambSt.connect(I.pre),I.ambMono.connect(I.pre),I.ambSend.connect(I.send),I.ev=q(1),I.evSend=q(.12),I.ev.connect(I.pre),I.ev.connect(I.evSend),I.evSend.connect(I.send),I.far=ae("lowpass",7e3,.5),I.farSend=q(.4),I.far.connect(I.pre),I.far.connect(I.farSend),I.farSend.connect(I.send),I.mus=q(0),I.musSend=q(.85),I.mus.connect(I.pre),I.mus.connect(I.musSend),I.musSend.connect(I.long),I.padF=ae("lowpass",800,.4),I.padF.connect(I.mus);let C=4*l,Fe=6*l,Le=l>>1,Me=[za($t(C+Le,X),C),za($t(C+Le,X),C)];rc(Me[0],Me[1]);let V=fe=>Et(fe,Ga,85,85,.7,l),Ee=[za(V(Gg(Fe+Le,X)),Fe),za(V(Gg(Fe+Le,X)),Fe)];rc(Ee[0],Ee[1]),I.white=He(Me),I.pink=He(Ee),I.washF=ae("bandpass",1800,.7),I.wash=q(0),I.white.connect(I.washF),I.washF.connect(I.wash),I.wash.connect(I.amb),I.gur=q(0),I.gur.connect(I.amb),I.rudF=ae("bandpass",420,1.4),I.rud=q(0),I.rudF.connect(I.rud),I.rud.connect(I.amb),te("gurgle","gurSrc",.8,[I.gur,I.rudF]),I.windF=ae("lowpass",400,.5),I.wind=q(0),I.pink.connect(I.windF),I.windF.connect(I.wind),I.wind.connect(I.amb),I.whF=ae("bandpass",1100,22),I.wh=q(0),I.white.connect(I.whF),I.whF.connect(I.wh),I.wh.connect(I.amb),I.leaf=q(0),I.leaf.connect(I.amb),te("rustle","leafSrc",1,[I.leaf]),I.luff=q(0),I.luff.connect(I.amb),te("flutter","luffSrc",1,[I.luff]),I.brF=ae("lowpass",150,.9),I.br=q(0),I.pink.connect(I.brF),I.brF.connect(I.br),I.br.connect(I.amb),I.ins=q(0),I.ins.connect(I.amb),te("insects","insSrc",1,[I.ins]);for(let fe of["lap","drip","creak","knock","trickle","rope","bump","fish","oar","meow","splash","scrape","tack"])for(let Ie=0;Ie<Vg[fe];Ie++)g.push([fe,Ie]);for(let fe of["discover","lantern","heron","bell","purr"])g.push([fe,0]);S.lap=a(.3,1.2),S.knock=a(4,10),S.trickle=a(2,6),S.drip=a(.5,3),S.bird=a(1,4),S.creak=a(4,10),S.pluck=a(9,15),S.pad=a(3,6)}function ve(){if(c&&e&&c.state!=="running"&&c.state!=="closed"){let X=c.resume();X&&X.catch&&X.catch(()=>{})}}function Ye(){if(!c){let X=globalThis.AudioContext||globalThis.webkitAudioContext;if(!X)return!1;try{c=new X({latencyHint:"interactive"})}catch{try{c=new X}catch{return!1}}}if(!u&&(u=!0,Ae(),e))try{let X=c.createBufferSource();X.buffer=c.createBuffer(1,1,l),X.connect(c.destination),X.start(0)}catch{}if(e&&!f&&typeof document<"u"){f=!0,document.addEventListener("visibilitychange",()=>{if(!(!c||c.state==="closed"))if(document.hidden){if(c.suspend){let X=c.suspend();X&&X.catch&&X.catch(()=>{})}}else ve()});for(let X of["pointerdown","touchend","keydown"])window.addEventListener(X,ve,{passive:!0});window.addEventListener("pageshow",ve)}return ve(),!0}function N(X){_.transient+=X,_.voices++,_.transient>_.peakTransient&&(_.peakTransient=_.transient)}function K(X){_.transient-=X,_.voices--}function ce(X){if(c.createStereoPanner){let I=c.createStereoPanner();return I.pan.value=Li(X,-1,1),I}return c.createGain()}function he(X,I,pe){if(_.voices>=L0&&!pe.must){_.dropped++;return}let C=Math.max(c.currentTime,pe.t||0),Fe=c.createBufferSource(),Le=c.createGain(),Me=ce(pe.pan||0);Fe.buffer=X.buf,Fe.playbackRate.value=X.rate*(pe.rate||1),Le.gain.value=pe.gain,Fe.connect(Le),Le.connect(Me),Me.connect(I);let V=3,Ee=null;pe.send&&(Ee=c.createGain(),Ee.gain.value=pe.sendGain,Me.connect(Ee),Ee.connect(pe.send),V=4),N(V),Fe.onended=()=>{K(V),Fe.disconnect(),Le.disconnect(),Me.disconnect(),Ee&&Ee.disconnect()},Fe.start(C)}function we(X,I,pe,C,Fe){if(_.voices>=L0-4){_.dropped++;return}let Le=c.createOscillator(),Me=c.createGain(),V=ce(Fe),Ee=X;Le.type=pe,Me.gain.setValueAtTime(0,X);for(let[fe,Ie,A,M,z]of I){let de=X+fe,$=Math.min(.012,Ie*.3);Le.frequency.setValueAtTime(A,de),Le.frequency.exponentialRampToValueAtTime(M,de+Ie),Me.gain.setValueAtTime(0,de),Me.gain.linearRampToValueAtTime(z*C,de+$),Me.gain.setValueAtTime(z*C,de+Ie*.55),Me.gain.linearRampToValueAtTime(0,de+Ie),Ee=de+Ie}Le.connect(Me),Me.connect(V),V.connect(h.far),N(3),Le.onended=()=>{K(3),Le.disconnect(),Me.disconnect(),V.disconnect()},Le.start(X),Le.stop(Ee+.05)}function Je(X,I){let pe=n(),C=Math.pow(n(),1.6),Fe=p.bird*(.18+.82*(1-C)),Le=a(-.9,.9),Me=[];if(pe<.42){let V=a(2700,5200),Ee=2+(n()*5|0),fe=n()<.6,Ie=0;for(let A=0;A<Ee;A++){let M=a(.045,.1),z=V*a(.9,1.25);Me.push([Ie,M,fe?z*a(1.15,1.5):z,fe?z:z*a(1.15,1.45),a(.6,1)]),Ie+=M+a(.04,.13)}we(X,Me,"sine",Fe,Le),n()<.35&&Ue(X+Ie+a(.3,.8),Me,Fe*.6,-Le)}else if(pe<.62){let V=a(4200,6400),Ee=10+(n()*14|0),fe=a(1.06,1.22),Ie=0,A=a(.07,.09);for(let M=0;M<Ee;M++){let z=A*.62;Me.push([Ie,z,V*fe,V,.35+.65*Math.sin(Math.PI*(M+1)/(Ee+1))]),Ie+=A,A=Math.max(.042,A*.955)}we(X,Me,"sine",Fe*.8,Le)}else if(pe<.8){let V=a(3300,4300),Ee=a(.78,.86),fe=n()<.3?3:2,Ie=0,A=V;for(let M=0;M<fe;M++){let z=a(.24,.34);Me.push([Ie,z,A*1.015,A*.985,1-M*.15]),Ie+=z+a(.05,.1),A*=Ee}we(X,Me,"sine",Fe*.9,Le)}else{let V=a(455,560);Me.push([0,.22,V*.95,V,.6],[.36,.62,V*1.06,V*.93,1],[1.12,.3,V*.97,V*.9,.7]),n()<.5&&Me.push([1.75,.6,V*1.05,V*.92,.85],[2.5,.28,V*.96,V*.9,.55]),we(X,Me,"sine",p.bird*a(.5,1.1),Le)}return I}function Ue(X,I,pe,C){we(X,I.map(Fe=>[Fe[0],Fe[1],Fe[2]*1.02,Fe[3]*1.02,Fe[4]]),"sine",pe,C)}function it(X){if(_.voices>=L0-2||y>=2)return;let I;do I=r()*Wg.length|0;while(I===L);L=I;let pe=Wg[I],C=c.createGain(),Fe=o(5,8),Le=o(4,9),Me=X+Fe+Le+17,V=[];C.gain.setValueAtTime(0,X),C.gain.linearRampToValueAtTime(p.pad,X+Fe),C.gain.setValueAtTime(p.pad,X+Fe+Le),C.gain.setTargetAtTime(0,X+Fe+Le,3.2),C.connect(h.padF);for(let fe of pe)for(let Ie=0;Ie<2;Ie++){let A=c.createOscillator();A.type=Ie?"triangle":"sine",A.frequency.value=Ha(fe),A.detune.value=(Ie?1:-1)*o(3,7),A.connect(C),A.start(X),A.stop(Me),V.push(A)}let Ee=V.length+1;N(Ee),y++,V[0].onended=()=>{K(Ee),y--,V.forEach(fe=>fe.disconnect()),C.disconnect()}}function Ze(X){let I=1+(r()*r()*4.2|0),pe=r()<.55?"harp":"kalimba",C=0;for(let Fe=0;Fe<I;Fe++){let Le=r()<.75?(r()*2|0)+1:(r()*3|0)+3;Y=Li(Y+(r()<.5?-Le:Le),0,qg.length-1);let Me=qg[Y];he(Q(pe,Me,Ha(Me)),h.mus,{t:X+C,gain:p.pluck*o(.5,1)*(pe==="harp"?1:.85),pan:o(-.5,.5)}),C+=o(.5,2.4)}}let Oe=(X,I,pe)=>{Math.abs(I-(X._v===void 0?X.value:X._v))>1e-4*(1+Math.abs(I))&&(X._v=I,X.setTargetAtTime(I,c.currentTime,pe))};function lt(X,I){if(!u||!c||e&&c.state!=="running")return;if(X=Li($n(X,.016),0,.1),T+=X,I&&(H.speed=Li($n(I.speed,H.speed),0,6),H.wind=Li($n(I.wind,H.wind),0,12),H.fill=mi($n(I.fill,H.fill)),H.luff=mi($n(I.luff,H.luff)),H.heelRate=Li($n(I.heelRate,0),-3,3),H.turnRate=Li($n(I.turnRate,0),-3,3),H.rudder=Li($n(I.rudder,0),-1,1),H.enclosure=mi($n(I.enclosure,H.enclosure)),H.foliage=mi($n(I.foliage,H.foliage)),H.sculling=mi($n(I.sculling,0)),H.wake=mi($n(I.wake,H.wake))),e&&g.length){let $=g.shift();typeof $=="function"?$():Q($[0],$[1])}let pe=h,C=c.currentTime+.02,Fe=H.enclosure,Le=1-Fe,Me=mi(H.speed/4),V=mi(H.wind/8),Ee=.6*_l(T*.13,t)+.4*_l(T*.41,t+7),fe=_l(T*.23,t+19);if(S.ctl+=X,S.ctl>=.03){S.ctl=0,Oe(pe.inLong.gain,Math.pow(Fe,.7),.25),Oe(pe.inShort.gain,Le*.8,.25),Oe(pe.amb.frequency,16e3*Math.pow(3600/16e3,Fe),.3),Oe(pe.ambSt.gain,1-.65*Fe,.3),Oe(pe.ambMono.gain,.85*Fe,.3),Oe(pe.ambSend.gain,.05+.3*Fe,.3),Oe(pe.evSend.gain,.1+.45*Fe,.3),Oe(pe.farSend.gain,.35+.5*Fe,.3);let $=mi(.75*Math.pow(Me,1.4)+.45*H.wake*(.25+.75*Me));Oe(pe.wash.gain,p.wash*$,.25),Oe(pe.washF.frequency,900+1500*Me+300*H.wake,.3),Oe(pe.gur.gain,p.gurgle*(.35+.9*Math.pow(Me,.8)*(.55+.45*H.wake)+.35*H.sculling),.3),pe.gurSrc&&Oe(pe.gurSrc.playbackRate,.72+.5*Me,.5);let xe=mi(Math.abs(H.rudder)*(.15+.85*Me)*Math.min(1,H.speed*2));Oe(pe.rud.gain,p.rudder*xe,.12),Oe(pe.rudF.frequency,330+420*Me+150*Math.abs(H.rudder),.2),Oe(pe.wind.gain,(p.air+p.wind*Math.pow(V,1.25)*(.5+.5*Ee))*(1-.3*Fe),.35),Oe(pe.windF.frequency,(380+1e3*V*(.55+.45*Ee))*(1-.25*Fe),.4);let De=mi((H.wind-3.2)/4.8);Oe(pe.wh.gain,p.whistle*De*De*(.35+.65*Ee)*(.6+.4*fe),.4),Oe(pe.whF.frequency,780+70*H.wind+380*fe+160*Ee,.5),Oe(pe.leaf.gain,p.leaves*H.foliage*(.1+.9*Math.pow(V,.9)*(.45+.55*Ee))*(1-.5*Fe),.4),pe.leafSrc&&Oe(pe.leafSrc.playbackRate,.85+.3*V,.6),Oe(pe.luff.gain,p.luff*Math.pow(H.luff,1.2)*(.25+.75*V),.08),pe.luffSrc&&Oe(pe.luffSrc.playbackRate,.78+.55*V+.1*fe,.3);let le=.62+.38*Math.sin(T*1.25+2.4*_l(T*.19,t+31));Oe(pe.br.gain,p.breath*H.fill*(.25+.75*V)*le*(.6+.4*Ee),.3),Oe(pe.brF.frequency,105+130*H.fill*V+30*Ee,.4),Oe(pe.ins.gain,p.insects*Le*Le*(.3+.7*H.foliage),.6),Oe(pe.mus.gain,m*(.55+.3*Le+.4*v),.8),Oe(pe.padF.frequency,520+500*_l(T*.05,t+43)+250*Le+300*v,1.5)}let Ie=($,xe)=>he(Z($,n),pe.ev,xe);if((S.lap-=X)<=0){let $=p.lap*a(.3,1)*(.8+.5*Me),xe=a(-.7,.7);Ie("lap",{t:C,gain:$,pan:xe,rate:a(.78,1.25)*(1+.15*Me)}),n()<.3&&Ie("lap",{t:C+a(.12,.32),gain:$*a(.3,.6),pan:-xe*.6,rate:a(1,1.4)}),S.lap=a(.55,2.3)/(1+2.2*Me)}(S.knock-=X)<=0&&(Ie("knock",{t:C,gain:p.knock*a(.4,1),pan:a(-.3,.3),rate:a(.85,1.15)}),S.knock=a(6,19)/(1+Me)),(S.trickle-=X)<=0&&(Ie("trickle",{t:C,gain:p.trickle*a(.4,1)*(.7+.6*Me),pan:a(-.8,.8),rate:a(.8,1.3)}),S.trickle=a(2.5,9)/(1+2*Me+H.sculling)),(S.drip-=X*(Fe*Fe))<=0&&(he(Z("drip",n),pe.ev,{t:C,gain:p.drip*a(.25,1),pan:a(-.9,.9),rate:a(.75,1.3),send:pe.long,sendGain:a(.4,.9)}),S.drip=n()<.25?a(.15,.5):a(.8,4.5));let A=Le*(.25+.75*H.foliage)+.04;(S.bird-=X*A)<=0&&(Je(C,A),S.bird=n()<.3?a(.25,.8):a(1,4.2));let M=Math.abs(H.heelRate-O),z=Math.abs(H.turnRate-k);O=H.heelRate,k=H.turnRate,w=(w+M*2.5+z*1.5+(Math.abs(H.heelRate)*.7+Math.abs(H.turnRate)*.3)*X)*Math.exp(-X/4),P-=X,S.creak-=X*(.35+.9*H.fill*V+.3*Me);let de=.45+.55*mi(H.fill*V*1.5+Me*.3);if(P<=0&&(w>F||S.creak<=0)){let $=n()<.3,xe=p.creak*a(.45,1)*de*(w>F?Li(w/F,1,1.6):.75);Ie($?"rope":"creak",{t:C,gain:xe*($?.6:1),pan:a(-.5,.5),rate:a(.8,1.2)}),w=0,F=a(.28,.65),P=a(.5,1.7),S.creak=a(7,22)}if(S.sinceOar+=X,H.sculling>.15&&S.sinceOar>3.2?(S.oar-=X)<=0&&(ot(C,{pan:(n()<.5?-1:1)*.25,gain:.45+.55*H.sculling},n),S.oar=2.1-.9*H.sculling+a(-.1,.1)):S.oar=.2,v*=Math.exp(-X/22),m>.001){let $=.45+.55*Le+1.2*v;(S.pad-=X*$)<=0&&(it(C),S.pad=o(30,62)),(S.pluck-=X*$)<=0&&(Ze(C),S.pluck=r()<.25?o(5,9):o(15,40))}}function ot(X,I,pe){he(Z("oar",pe),h.ev,{t:X,gain:b.oar*I.gain,pan:I.pan,rate:(.9+.2*pe())*(I.pitch0||1),must:!0}),pe()<.45&&he(Z("rope",pe),h.ev,{t:X+.25+.2*pe(),gain:p.creak*.5*I.gain,pan:I.pan,rate:.7+.2*pe()})}function yt(X,I){if(!u||!c||e&&c.state!=="running")return!1;I=I||{};let pe=Li($n(I.pan,0),-1,1),C=mi($n(I.gain,1)),Fe=Li($n(I.pitch,1),.25,4),Le=c.currentTime+.015,Me=h,V=s,Ee=fe=>1+(V()*2-1)*fe;switch(X){case"discover":he(Q("discover"),Me.ev,{t:Le,gain:b.discover*C,pan:pe*.5,rate:Fe,send:Me.long,sendGain:.9,must:!0}),v=1,y||(S.pad=Math.min(S.pad,3)),S.pluck=Math.max(S.pluck,9);break;case"lantern":he(Q("lantern"),Me.ev,{t:Le,gain:b.lantern*C,pan:pe,rate:Fe*[1,1.122,1.335,1.498][V()*4|0],send:Me.long,sendGain:.5,must:!0}),v=Math.max(v,.35);break;case"bump":he(Z("bump",V),Me.ev,{t:Le,gain:b.bump*(.12+.88*C),pan:pe,rate:Fe*Ee(.08)*(1.12-.22*C),must:!0}),w+=.2*C;break;case"scrape":he(Z("scrape",V),Me.ev,{t:Le,gain:b.scrape*(.2+.8*C),pan:pe,rate:Fe*Ee(.12),must:!0});break;case"tack":he(Z("tack",V),Me.ev,{t:Le,gain:b.tack*(.3+.7*C),pan:pe,rate:Fe*Ee(.06),must:!0}),P=1.2;break;case"heron":he(Q("heron"),Me.ev,{t:Le,gain:b.heron*C,pan:pe,rate:Fe*Ee(.05),send:Me.send,sendGain:.5,must:!0});break;case"cat":I.purr===!0||I.purr===void 0&&V()<.15?he(Q("purr"),Me.ev,{t:Le,gain:b.purr*C,pan:pe,rate:Fe*Ee(.05),must:!0}):he(Z("meow",V),Me.ev,{t:Le,gain:b.cat*C*(.7+.3*V()),pan:pe,rate:Fe*Ee(.07),must:!0});break;case"bell":he(Q("bell"),Me.far,{t:Le,gain:b.bell*C,pan:pe,rate:Fe,send:Me.long,sendGain:.5,must:!0});break;case"fish":he(Z("fish",V),Me.ev,{t:Le,gain:b.fish*C,pan:pe,rate:Fe*Ee(.15),must:!0});break;case"splash":he(Z("splash",V),Me.ev,{t:Le,gain:b.splash*(.25+.75*C),pan:pe,rate:Fe*Ee(.1),must:!0});break;case"oar":S.sinceOar=0,ot(Le,{pan:pe,gain:C,pitch0:Fe},V);break;default:return!1}return!0}return{start:Ye,setMaster(X){d=mi($n(X,1)),h&&h.master.gain.setTargetAtTime(d,c.currentTime,.05)},setMusic(X){m=mi($n(X,1))},update:lt,event:yt,get context(){return c},get running(){return!!c&&u&&(c.state==="running"||!e)},suspend(){c&&e&&c.suspend&&c.suspend()},resume:ve,stats(){return{persistent:_.persistent,transient:_.transient,total:_.persistent+_.transient,voices:_.voices,peakTransient:_.peakTransient,dropped:_.dropped,buffers:_.built,warmQueue:g.length}},dispose(){c&&e&&c.close&&c.close(),u=!1}}}var{sqrt:tt,abs:_e,min:nt,max:Ve,floor:bt,sin:is,cos:bi,atan2:ss,exp:ac}=Math,Sr=Math.PI,wl=Sr*2,Nt=(i,e)=>tt(i*i+e*e),Qr=(i,e,t)=>i+(e-i)*t;function Pe(i,e,t){let n=(t-i)/(e-i);return n=n<0?0:n>1?1:n,n*n*(3-2*n)}var si=(i,e)=>Pe(e,-e,i),gt=i=>i<=0||i>=1?0:tt(1-(2*i-1)*(2*i-1)),Hs=i=>i<=0?0:i>=1?1:tt(i*(2-i)),El=i=>i<=0?0:i>=1?1:1-tt(1-i*i),ea=i=>i<=0?0:i>=1?1:i*i*(3-2*i);function MS(i,e,t){let n=Ve(t-_e(i-e),0)/t;return Ve(i,e)+n*n*t*.25}function yr(i,e,t){let n=Math.imul(i,668265261)^Math.imul(e,374761393)^Math.imul(t,2654435761)|0;return n=Math.imul(n^n>>>15,739982445),n=Math.imul(n^n>>>12,695872825),((n^n>>>15)>>>0)*23283064365386963e-26}function gi(i,e,t){let n=bt(i),s=bt(e),r=i-n,a=e-s;r=r*r*(3-2*r),a=a*a*(3-2*a);let o=yr(n,s,t),c=yr(n+1,s,t),l=yr(n,s+1,t),h=yr(n+1,s+1,t);return o+(c-o)*r+(l-o)*a+(o-c-l+h)*r*a}var ks=1,zs=0,Zg=1,ji=1,U0=.4,O0=.8,xi=1,Ni=.5,SS=0,wS=0,ES=0,TS=0,yl=0,Ml=0;function ta(i,e,t,n,s){let r=bt(e/t),a=e-r*t,o=n*(.7+.6*yr(r,7,s)),c=i+o*yr(r,13,s),l=bt(c/o),h=c-l*o;ES=l,TS=r,SS=h/o,wS=a/t,yl=c-h+.5*o-o*yr(r,13,s),Ml=r*t,xi=nt(nt(a,t-a),nt(h,o-h)),Ni=yr(l,r,s+3)}function Re(i,e){if(i>0){let t=i*2.5;t>zs&&(zs=t>1?1:t)}return i*e*1.35*Zg}function F0(i,e){if(i<0)return e[2];let t=0;for(let n=0;n<e.length;n+=4){let s=e[n];if(i<t+s){let r=(i-t)/s,a=e[n+2],o=e[n+3];switch(e[n+1]){case 0:return o;case 1:return a+(o-a)*Hs(r);case 2:return a+(o-a)*El(r);case 3:return a+(o-a)*ea(r);case 4:return a+o*gt(r);default:return a+(o-a)*r}}t+=s}return e[e.length-1]}function Nn(i,e){return .25*F0(i-.006,e)+.5*F0(i,e)+.25*F0(i+.006,e)}function Hn(i,e,t,n){let s=_e(i)-t,r=_e(e)-n;return s>0&&r>0?Nt(s,r):Ve(s,r)}function Jg(i){if(i<.55){let t=i/.55;return tt(1-.75*t*t)}let e=(1-i)/.45;return .5*e*tt(e)}function AS(i,e,t,n){if(e>=n)return Nt(i,e-n);let s=e/n,r=t*Jg(s),a=t*Jg(nt(1,s+.02)),o=(r-a)/(.02*n);return(i-r)/tt(1+o*o)}function pn(i,e,t,n,s,r,a){let o=_e(e),c=t-r;if(c<=0){let l=o-n,h=s-t;return l>0&&h>0?Nt(l,h):Ve(l,h)}switch(i){case 0:return Nt(o,c)-n;case 1:{let l=n*a;return Nt(o+l-n,c)-l}case 2:return AS(o,c,n,a);default:{let l=.38*n;return nt(nt(Nt(o-.62*n,c)-l,Nt(o-.438*n,c-.438*n)-l),nt(Nt(o,c-.62*n)-l,Nt(o,c)-.7*n))}}}var Tl=i=>-.16*i-.3*(.5+.5*nt(1,i));function Fn(i,e,t,n){let s=e-n;return s>0?t*ss(i,s):(i>0?1:-1)*(1.5708*t-s)}function N0(i){return i<.045?-.16+.05*gt(i/.045):i<.1?-.16+.12*El((i-.045)/.055):i<.115?-.03:i<.215?-.015:i<.26?-.015+.105*Hs((i-.215)/.045):.09}function RS(i,e,t,n){let s=i/t,r=.004/t,a=(N0(s-r)+2*N0(s)+N0(s+r))*.25*t;if(s>.115&&s<.215){let o=(s-.165)*t,c=0;if(n===0){let l=.085*t,h=(e/l-bt(e/l)-.5)*l,u=(h*h+o*o)/(.00135*t*t);c=u<1?tt(1-u):0}else if(n===1){let l=.1*t,h=_e(e/l-bt(e/l)-.5),u=(s-.115)/.1,f=.48*(1-u*u);if(h<f){let d=h/f;c=(.35+.65*tt(1-d*d))*(h<.06?1.2:1)}}else if(n===2){let l=o/(.05*t);c=(.45+.55*is((e+o*1.6)*wl/(.07*t)))*(1-l*l)}else{let l=.13*t,h=(e/l-bt(e/l)-.5)*l,u=Nt(h,o)/(.045*t);c=u<1?u<.45?tt(1-u*u/.2025):.75*gt((u-.45)/.55):0}a+=Re(c,.017*t)}return a}function Un(i,e,t,n,s,r){let a=.275*n;if(e>=a+.012)return i;let o;return e>=0?(o=RS(e,t,n,r),e>a-.012&&(o=Qr(o,i,Pe(a-.012,a+.012,e)))):s===0?o=-.16*n-1.15*Pe(0,.12,-e):s===1?o=-.16*n-(.24*Pe(0,.1,-e)+.06*Pe(.1,.6,-e))*(.5+.5*nt(1,n)):o=-.16*n-.03*Pe(0,.04,-e),o}function Ai(i,e,t,n,s){if(e>.006)return i;if(e>-t){let r=-e/t,a=r<.45?n*(.75+.25*gt(r/.45)):Qr(n,s,ea((r-.45)/.55));return Qr(i,a,si(e,.006))}return s}function mn(i,e,t,n){let s=i*i+e*e;if(s>=t*t)return 0;let r=tt(s)/t,a=ss(e,i),o=bi(a*n*.5),c=_e(o),l=tt(1-o*o),h=0,u=.3+.56*tt(c),f=r/u;f<1&&(h=tt(1-f*f*f*f)*(.45+.45*c)*(.75+.25*f));let d=.25+.5*tt(l),m=r/d;return m<1&&(h=Ve(h,.5*tt(1-m*m*m*m))),r<.2&&(h=Ve(h,.55+.45*tt(1-r*r*25))),r>.88&&(h=Ve(h,.7*gt((r-.88)/.12))),h}function vi(i,e,t,n){let s=Nt(i,e);if(s>=t)return 0;let r=s/t;if(r<.2){let u=r/.2;return tt(1-u*u)*(.8+.2*bi(ss(e,i)*5))}let a=ss(e,i*n),o=r*1.6-a*.159155,c=o-bt(o),l=(c-.5)/(.24+.1*r),h=l*l<1?tt(1-l*l)*(.6+.4*r):0;if(r>.74){let u=(r-.74)/.26,f=_e(bi(a*3.5+1));h=Ve(h,f*tt(1-u*u)*.7*Pe(.74,.8,r))}return h*Pe(1,.95,r)}function Al(i,e,t,n){let s=bt(i/t),r=i-(s+.5)*t,a=s&1?1:-1,o=nt(t*.5,n*.8)*.98,c=vi(r,(e-a*n*.16)*a,o,1),l=(e-.86*n*is(Sr*i/t))/(.1*n);l*l<1&&(c=Ve(c,.75*tt(1-l*l)));let h=_e(r)-t*.5,u=_e(e)-n*.5,f=1-h*h/(.03*t*t)-u*u/(.12*n*n);return f>0&&(c=Ve(c,.8*tt(f))),c}function oc(i,e,t,n){let s=i*wl/t,r=is(s),a=bi(s),o=n*.42,c=(e-n*r)/o,l=(e+n*r)/o,h=0;c*c<1&&(h=tt(1-c*c)*(.8+.2*a)),l*l<1&&(h=Ve(h,tt(1-l*l)*(.8-.2*a)));let u=(i/(t*.5)-bt(i/(t*.5))-.5)*t*.5,f=Nt(u,e)/(n*.45);return f<1&&(h=Ve(h,.9*tt(1-f*f))),h}function gs(i,e,t,n){let s=(i/t-bt(i/t))*t,r=e/n;if(r*r>=1)return 0;let a=(s-.33*t)/(.3*t),o=1-a*a-r*r;if(o>0)return tt(o);let c=_e(s-.82*t)-.09*t;return _e(c)<.055*t||_e(s-.82*t)<0?.8*tt(1-r*r):0}function na(i,e,t){let n=_e(i/e-bt(i/e)-.5);return Pe(t*.5+.04,t*.5-.04,n)}function wr(i,e,t,n){let s=e/n;if(s<0||s>1)return 0;let r=_e(i/t-bt(i/t)-.5),a=.47*(1-s*s*tt(s)),o=0;if(r<a){let c=r/a;o=.45+.3*c*c+(c>.72?.25*gt((c-.72)/.28):0)+(c<.14?.3*(1-c/.14):0),o*=.75+.25*s}else{let c=.5-r,l=s/.8,h=.4*(1-l*l);if(l<1&&c<h){let u=c/h;o=.2+.2*(1-u*u)}}return o>1?1:o}function Mn(i,e,t){t*=1.4;let n=(i/t-bt(i/t)-.5)*t,s=(e/t-bt(e/t)-.5)*t,r=n*n+s*s,a=tt(r),o=0;if(r>1e-9){let l=_e(n*n-s*s)/r,h=t*.47*(.3+.7*l),u=a/h;u<1&&(o=tt(1-u*u)*(.5+.5*l))}let c=Nt(_e(n)-t*.5,_e(s)-t*.5)/(t*.2);return c<1&&(o=Ve(o,.7*tt(1-c*c))),a<t*.11&&(o=Ve(o,.9)),o}function $g(i,e,t){let n=(i+e)/t,s=(i-e)/t,r=1-_e(n-bt(n)-.5)*2,a=1-_e(s-bt(s)-.5)*2,o=nt(r,a);return o<.16?0:tt((o-.16)/.84)*(.7+.3*r*a)}function B0(i,e,t){let n=t*.5,s=bt(e/n),r=i+(s&1)*n,a=(r/t-bt(r/t)-.5)*t,o=e-s*n,c=Nt(a,o-n)/n;return c<1?.2+.8*c*c*c:.12}function k0(i,e,t,n){let s=(i/t-bt(i/t)-.5)*t,r=mn(s,e,n,8);if(r>0)return r;let a=Nt(_e(s)-t*.5,e)/(n*.32);return a<1?.7*tt(1-a*a):0}function CS(i,e,t){let n=i/t,s=e/(t*1.7320508),r=n-bt(n)-.5,a=(s-bt(s)-.5)*1.7320508,o=n+.5-bt(n+.5)-.5,c=(s+.5-bt(s+.5)-.5)*1.7320508;return r*r+a*a>o*o+c*c&&(r=o,a=c),r=_e(r),a=_e(a),(.5-Ve(r,r*.5+a*.8660254))*t}function z0(i,e,t,n,s){if(n===1)return s-CS(i,e,t);let r=(i/t-bt(i/t)-.5)*t,a=(e/t-bt(e/t)-.5)*t;if(n===0){let l=nt(_e(Nt(r,a)-.5*t),_e(Nt(_e(r)-.5*t,_e(a)-.5*t)-.5*t));return s-l}let o=_e(r)+_e(a),c=nt(_e(o-.5*t)*.7071,_e(Nt(r,a)-.16*t));return s-c}function qu(i,e){return i>0?e+.03*tt(nt(1,i/.02)):e-1.1*Pe(0,.035,-i)}function Ti(i,e,t,n,s,r){if(e<t||e>n)return-9;s*=1.15;let a=n-t,o=e-t,c=n-e,l=nt(s*2.4,a*.14),h=nt(s*3.2,a*.18),u,f=0,d=0,m=0;if(o<l){let p=o/l;p<.3?(f=1,u=s*1.5):p<.6?u=s*(1.12+.3*gt((p-.3)/.3)):p<.82?u=s*(1.1-.06*gt((p-.6)/.22)):u=s*(1.02+.14*gt((p-.82)/.18))}else if(c<h){let p=1-c/h;p>.8?(f=1,u=s*1.75):p<.12?u=s*(.88+.16*gt(p/.12)):(m=(p-.12)/.68,u=s*(.88+.72*m*m),d=3)}else m=(o-l)/(a-l-h),u=s*(1-.13*m*m+.025*is(Sr*m)),d=1;let x=i/u;if(x>=1||x<=-1)return-9;if(f)return u*1.2*nt(1,.6+(1-_e(x))*8);let g=u*tt(1-x*x);if(d===1){if(r===1)g-=s*.08*(.5+.5*bi(x*9.5));else if(r===2)g-=s*.08*(.5+.5*bi(x*6+e*1.1/s));else if(r===3){let p=e/(s*3.2);g+=s*.09*gt((p-bt(p))*4-1.5)}}else d===3&&(g+=Re(_e(bi(x*4.2))*(.3+.7*m),s*.16));return g+u*.4}function H0(i,e,t,n,s,r,a){if(e<t||e>n)return-9;let o=_e(i),c=n-t,l=e-t,h=n-e,u=nt(s*1.1,c*.12),f=nt(s*1.6,c*.16),d=0,m=1;if(l<u){let b=l/u;d=b<.35?1:b<.7?.5+.4*gt((b-.35)/.35):.4*(1-El((b-.7)/.3)),m=0}else if(h<f){let b=1-h/f;d=b<.1?.3*gt(b/.1):b<.75?.9*ea((b-.1)/.65):1,m=2}let x=r*(1+.9*d),g=s+r*.8*d;if(o>g)return-9;let p=x*Pe(0,.02,g-o+.004);if(m===1&&a>0&&o<s*.86){let b=bi(i/(s*.86)*Sr*a),y=Pe(.02,.1,nt(l-u,h-f));p-=y*(b>0?.022*tt(b):0)}else if(m===2&&d>.3&&d<1){let b=vi(o-g+f*.36,e-(n-f*.52),f*.3,1);p+=Re(Ve(b,o<s*.25?.6*(1-o/(s*.25)):0),.025)}return p}function Sl(i,e,t,n){let s=_e(i);if(s>t||e<0||e>1)return-9;let r=n*(.1+.9*e*e*(3-2*e))+n*.1*gt((e-.04)/.32);return r*=.93+.07*bi(i/t*wl),r*Pe(0,.015,t-s+.003)}function G0(i,e,t,n,s){if(t<0||t>.86||i>n)return-9;let r;if(t<.13)r=s*(.5+.5*ea(t/.09))*(t>.09,1);else if(t>.72)r=t<.82?s*.9+.06*gt((t-.72)/.1):s*.93;else{let a=(t-.13)/.59;if(i>n-.14){r=s*.96;let o=_e(n-.07-i)/.045+_e(a-.5)/.36;o<1&&(r-=.02*(1-o*o))}else{let c=(e/.17-bt(e/.17)-.5)*.17,l=(a-.3)/.2,h=(a-.93)/.06,u=(a-.04)/.05,f=.17*(.13+.27*ac(-l*l)+.11*ac(-h*h)+.13*ac(-u*u));r=_e(c)<f?s*.6+tt(f*f-c*c):s*.25,zs<.5&&(zs=.5)}}return r*Pe(0,.012,n-i+.003)}function V0(i,e,t){let n=Nt(i,e-t)/.075,s=n<1?.07*tt(1-n*n)+.02:0,r=(Nt(i,e)-t)/.024;return r*r<1&&(s=Ve(s,.035+.024*tt(1-r*r))),s}var W0=new Float64Array([0,.48,.21,.46,.025,0,.9,.058,.07,.07,0,.955,.07,.05,.055,0,.82,.04,.05,.05,0,.7,.15,.13,.08,0,.56,.12,.14,.075,-.16,.62,.045,.17,.055,.16,.62,.045,.17,.055,-.1,.5,.09,.04,.07,.1,.5,.09,.04,.07,0,.5,.055,.06,.09,0,.27,.135,.3,.07,0,.07,.16,.06,.06,-.07,.02,.05,.025,.05,.07,.02,.05,.025,.05]),PS=new Float64Array([0,.6,.24,.33,.03,0,.9,.06,.072,.075,0,.96,.072,.05,.06,0,.81,.04,.05,.05,0,.66,.14,.16,.085,-.15,.75,.06,.055,.07,.15,.75,.06,.055,.07,-.19,.6,.045,.15,.06,.19,.6,.045,.15,.06,-.17,.45,.05,.07,.1,.17,.45,.05,.07,.1,0,.4,.27,.085,.14,-.19,.4,.085,.08,.15,.19,.4,.085,.08,.15,0,.2,.25,.2,.12,-.2,.2,.06,.19,.13,.2,.2,.06,.19,.13,-.19,.03,.07,.035,.14,.19,.03,.07,.035,.14]),Xu=new Float64Array([0,.05,.13,.05,.07,0,.15,.05,.08,.05,0,.42,.2,.26,.14,0,.72,.07,.12,.07,0,.85,.12,.035,.08,-.2,.62,.045,.12,.04,.2,.62,.045,.12,.04,0,.96,.05,.08,.05]);function Va(i,e,t,n,s){let r=e/s,a=(t-n)/s;if(a<-.02||a>1.1||r>.45||r<-.45)return 0;let o=0;for(let c=0;c<i.length;c+=5){let l=(r-i[c])/i[c+2],h=(a-i[c+1])/i[c+3],u=1-l*l-h*h;if(u>0){let f=i[c+4]*tt(u);o=o>0?MS(o,f,.04):f}}return o>0&&(zs=1,a<.36&&i!==Xu&&(o*=1+.045*bi(r*90+a*6))),o*s*(.7+.3*Zg)}function Ui(i,e){if(i>.2)return 0;let t=.085*si(i-.145,.008)-.03*si(i-.075,.006),n=(e*2-bt(e*2)-.5)*.5,s=i/.05+_e(n)/.13;if(s<1)t+=.042*(1-s*s);else{let r=(i*i+(_e(n)-.25)*(_e(n)-.25))/7e-4;r<1&&(t+=.028*tt(1-r))}return Ve(t,.05*gt((i-.15)/.045))}var Rl=[1.7,0,.22,.22,.12,4,.22,.05,.14,3,.22,.09,1.84,0,.09,.09,.12,1,.09,.15,.08,0,.15,.15];function ju(i,e){let t=Nn(e,Rl),n=e/.46-bt(e/.46),s=nt(n,1-n)*.46;return e<3.78&&(t-=.045*Pe(.035,0,nt(s,_e(i-.3)))),t}var IS=[.06,0,.1,.1,.1,4,.1,.04,.46,3,.12,.36,.08,0,.36,.36,.1,1,.36,.44,.12,0,.44,.44,.08,5,.44,.3];function DS(i,e){let t=Nn(e,IS)*si(i-.13,.006);return t-=.02*si(_e(i-.075)-.014,.005)*Pe(.2,.26,e)*Pe(.7,.64,e),t}var LS=[.1,0,.16,.16,.06,4,.16,.03,.78,0,.12,.12,.08,1,.12,.2,.1,0,.2,.2,.08,5,.2,.1];function Cl(i,e){if(e>1.2)return NaN;let t=Nn(e,LS);if(e>.24&&e<.86){let n=i/.09+_e(e-.55)/.27;t-=.022*si(Ve(i-.11,_e(e-.55)-.25),.006),n<1&&(t+=.03*(1-n*n))}return t}var FS={bay:[4,5],base:[4,4],band:[4,1],cap:[4,2],pier:[1,5],plain:[4,5]},NS=Object.create(null),Ku={};function Ht(i,e,t,n){n=n||{};let s=7;for(let a=0;a<i.length;a++)s=Math.imul(s,31)+i.charCodeAt(a)|0;let r=FS[e];NS[i]={name:i,kind:e,fn:t,w:r[0],h:r[1],seed:s&65535,ch:n.ch||.36+.1*yr(s,1,1),bl:n.bl||.8,chip:n.chip||.8,joint:n.joint===void 0?1:n.joint,end:n.end||null},Ku[i]={w:r[0],h:r[1],kind:e,weight:n.weight===void 0?1:n.weight,tags:n.tags||[]}}function US(i,e,t,n){switch(i){case 0:return Al(e,t,n*1.3,n*.5);case 1:return oc(e,t,n*1.2,n*.27);case 2:return wr(e,t+n*.5,n*.45,n);case 3:return Mn(e,t,n*.5);case 4:return k0(e,t,n*1.25,n*.47);default:return Ve(gs(e,t-n*.3,n*.5,n*.14),na(e,n*.42,.55)*(t<n*.1?1:0)*.9)}}function Ri(i,e,t,n,s,r,a,o){if(t<n||t>s||e<a||e>o)return i;let c=s-n,l=(t-n)/c,h=nt(.24,.065/c),u;if(l<h)u=.02+.055*gt(l/h);else if(l>1-h)u=.02+.075*Hs((l-1+h)/h*1.3);else{let f=c*(1-2*h);u=-.03*Pe(0,.012,nt(l-h,1-h-l)*c)+Re(US(r,e-2,(l-.5)*c,f),.024)}return Qr(i,u,Pe(0,.012,nt(e-a,o-e)))}function Wa(i,e,t,n,s,r){if(t<n||t>s||e<.22||e>3.78)return i;let a=e-2,o=(n+s)*.5,c=(s-n)*.5;if(r===0){let l=Hn(a,t-o,1.7,c-.02);if(i=Ai(i,l,.08,.06,-.04),l<-.08){let h=mn(a,t-o,c*.86,10);i+=h>0?Re(h,.06)+.015:Re(Ve(vi(_e(a)-.62,t-o,c*.8,1),vi(_e(a)-1.28,t-o,c*.8,-1)),.032)}}else if(r===1){let h=(a/.445-bt(a/.445)-.5)*.445,u=.445*.34,f=s-.08-u*1.25,d=pn(1,h,t,u,n+.08,f,1.4);if(i=Un(i,d,Fn(h,t,u,f),.32,1,0),d<-.02){let m=Nt(h,t-(n+f)*.5-.02)/(u*.55);m<1&&(i+=Re(tt(1-m*m),.05))}else if(d>.09){let m=Nt(_e(h)-.2225,t-s+.13)/.06;m<1&&(i+=Re(tt(1-m*m),.025))}}else if(r===2){let h=(a/1.19-bt(a/1.19)-.5)*1.19,u=Hn(h,t-o,1.19*.5-.05,c-.04);if(i=Ai(i,u,.08,.065,-.045),u<-.08){let f=mn(h,t-o,nt(c,.595)*.72,8);i+=f>0?Re(f,.04):Re(vi(_e(h)-1.19*.5+.2,_e(t-o)-c+.2,.13,1),.018)}}else{let l=(t-n)/(s-n);l>.52?i=.01+Re(wr(a,s-t,.2,(s-n)*.46),.035):l>.45?i=.03*gt((l-.45)/.07)+.01:i=-.012+Re(oc(a,t-n-(s-n)*.225,.42,(s-n)*.11),.024)}return i}function cc(i,e,t,n,s,r){r*=1.5;let a=t-n;if(a<-.14||a>.03||e>s)return i;let o=(a+.14)/.17,c=o<.45?r*.25+r*.5*El(o/.45):o<.8?r*(.75+.25*gt((o-.45)/.35)+0):r*.8;return Ve(i,c*Pe(0,.012,s-e+.003))}var q0=[.16,0,.07,.07,.06,4,.07,.03,.06,2,.07,0],Mr=(i,e,t)=>i<e?e:i>t?t:i;Ht("bay_cusped_balcony","bay",(i,e)=>{let t=nt(i,4-i);if(t<.19)return Ui(t,e);let n=i-2,s=_e(n),r=0;if(r=Ri(r,i,e,4.32,4.94,0,.19,3.81),s>1.5&&e>.08&&e<4.24){let l=s-1.655;_e(l)<.115&&(r=-.014+Re(oc(e,l,.24,.05),.022))}let a=Hn(n,e-2.74,1.44,1.5);if(a<.006&&(r=Ai(r,a,.1,.08,-.05),a<-.1)){let l=e>3?mn(s-1.02,e-3.78,.3,8):0;r+=l>0?Re(l,.04):Re(Mn(n,e,.17),.012)}let o=pn(3,n,e,.82,1.3,3,0);r=Un(r,o,Fn(n,e,.82,3),1,0,1);let c=Ti(s-1.2,e,1.3,3.02,.085,1);if(c>-1&&(r=Ve(r,c)),e<1.34&&s<1.56)if(e<.46){let l=(e-.06)/.4,h=Sl(s-.45,l,.1,.36);h<-1&&(h=Sl(s-1.3,l,.1,.36)),h>-1?r=Ve(r,h):l>0&&s<1.5&&(r=.015+Re(Mn(n,e,.15),.012))}else{let l=G0(s,n,e-.46,1.52,.4);l>-1&&(r=Ve(r,l))}return r},{weight:1.2,tags:["window","balcony","open"]});Ht("bay_paired_lancets","bay",(i,e)=>{let t=nt(i,4-i);if(t<.19)return Ui(t,e);let n=i-2,s=_e(n),r=0;r=Ri(r,i,e,4.56,4.94,5,.19,3.81),r=Wa(r,i,e,.08,.9,0),e>.92&&e<1.01&&(r=.045*na(n,.11,.55));let a=pn(1,n,e,1.28,1.15,2.7,1.25);if(a>.28&&e>1.2&&e<4.52){let d=mn(s-1.46,e-4.14,.25,6);r=d>0?Re(d,.04):-.012*Pe(1.2,1.26,e)+Re(Mn(n,e,.2),.01)}r=Un(r,a,Fn(n,e,1.28,2.7),1,2,0),a<-.04&&(r+=Re($g(n,e-.05,.16),.016));let o=s-.56,c=pn(1,o,e,.4,1.15,2.5,1.6),l=_e(e-3.52),h=nt(Nt(s-.16,l)-.15,Nt(s,l-.16)-.15),u=nt(c,h);u<.15&&(r=Un(r,u,c<h?Fn(o,e,.4,2.5):ss(n,e-3.52)*.3,.5,0,0));let f=Ti(n,e,1.15,2.52,.065,2);return f>-1&&(r=Ve(r,f-.04)),f=Ti(s-1.12,e,1.15,2.52,.06,0),f>-1&&(r=Ve(r,f-.05)),f=Ti(s-1.62,e,1.15,2.72,.075,1),f>-1&&(r=Ve(r,f)),r=cc(r,s,e,1.15,1.74,.14),r},{weight:1.2,tags:["window","open"]});Ht("bay_triple_loggia","bay",(i,e)=>{let t=nt(i,4-i);if(t<.19)return Ui(t,e);let n=i-2,s=_e(n),r=0;if(r=Ri(r,i,e,4.14,4.94,2,.19,3.81),e>3.92&&e<4.14)return .02+.06*gt((e-3.92)/.13)+Re(gs(n,e-4.09,.09,.028),.02);if(e<.34)return e>.06?Nn(e-.06,q0)+(e<.22?Re(Mn(n,e-.14,.16),.008):0):0;if(e>2.75&&e<3.92){r=-.02;let l=mn(s-.55,e-3.5,.25,8);l<=0&&(l=mn(s-1.64,e-3.56,.15,6)),r+=l>0?Re(l,.045):Re(B0(n,e,.17),.016)}let a=n-1.1*Mr(Math.round(n/1.1),-1,1),o=pn(0,a,e,.44,.34,2.85,0);if(r=Un(r,o,Fn(a,e,.44,2.85),.6,0,3),o<0&&e<.99)if(e>.87)r=Ve(r,-.02+.05*gt((e-.87)/.12));else{let h=(a/.147-bt(a/.147)-.5)*.147,u=(e-.34)/.53,f=(u-.3)/.2,d=(u-.95)/.07,m=(u-.03)/.06,x=.147*(.13+.27*ac(-f*f)+.15*ac(-d*d)+.15*ac(-m*m));_e(h)<x&&(r=Ve(r,-.07+tt(x*x-h*h)))}let c=Ti(s-.55,e,.34,2.9,.095,0);return c<-1&&(c=Ti(s-1.65,e,.34,2.9,.095,0)),c>-1&&(r=Ve(r,c-.02)),r},{weight:1,tags:["arcade","open"]});Ht("bay_niche_standing","bay",(i,e)=>{let t=nt(i,4-i);if(t<.19)return Ui(t,e);let n=i-2,s=_e(n),r=0;r=Ri(r,i,e,4.46,4.94,1,.19,3.81),r=Wa(r,i,e,.08,.84,2);let a=Hn(s-1.5,e-2.66,.27,1.66);a<.006&&(r=Ai(r,a,.05,.03,-.03),a<-.05&&(r+=Re(Al(e,s-1.5,.44,.21),.026)));let o=pn(2,n,e,.62,1,2.9,1);if(e>2.95&&o>.27&&o<.4&&(r=Ve(r,.015+.065*gt((o-.27)/.13))),r=Un(r,o,Fn(n,e,.62,2.9),1,1,2),o<0){e<1.32&&s<.44&&(r=Ve(r,-.2-.05*Pe(1.2,1.1,e)+.03*gt((e-1.22)/.1)));let h=Va(W0,n,e,1.32,1.95);h>0&&(r=Ve(r,Tl(1)+h*2))}let c=1-n*n/.0081-(e-4.31)*(e-4.31)/.0144;c>0&&(r=Ve(r,.1*tt(c)));let l=Ti(s-.99,e,.9,2.97,.085,2);return l>-1&&(r=Ve(r,l)),r=cc(r,s,e,1,1.16,.12),r},{weight:.9,tags:["niche","figure","closed"]});var Qg=[.07,4,.02,.04,.12,0,.05,.05,.07,1,.05,.12,.08,0,.12,.12,.06,5,.12,.06];Ht("bay_niche_seated","bay",(i,e)=>{let t=nt(i,4-i);if(t<.19)return Ui(t,e);let n=i-2,s=_e(n),r=0;if(r=Ri(r,i,e,4.3,4.94,4,.19,3.81),r=Wa(r,i,e,.08,.92,1),e>3.84&&e<4.24&&s<1.76)return r=Nn(e-3.84,Qg),e>3.92&&e<4.02&&(r+=Re(gs(n,e-3.97,.1,.03),.02)),r;let a=pn(3,n,e,.92,1.1,2.55,0);if(e>2.4&&e<3.84&&s<1.3&&a>.27){let c=vi(s-1,e-3.44,.3,1);r=-.02+(c>0?Re(c,.035):Re(Mn(n,e,.12),.01))}if(r=Un(r,a,Fn(n,e,.92,2.55),1,1,0),a<0){e<1.86&&s<.62&&(r=Ve(r,-.34+.03*gt((e-1.74)/.12)-.02*Pe(1.3,1.24,e)+(e<1.7?Re(Mn(n,e,.15),.012):0)));let c=Va(PS,n,e,1.24,2);c>0&&(r=Ve(r,Tl(1)+c*1.6))}let o=H0(s-1.5,e,.96,3.84,.15,.07,3);return o>-1&&(r=Ve(r,o)),r=cc(r,s,e,1.1,1.32,.12),r},{weight:.8,tags:["niche","figure","closed"]});Ht("bay_jali_ogee","bay",(i,e)=>{let t=nt(i,4-i);if(t<.19)return Ui(t,e);let n=i-2,s=_e(n),r=0;if(r=Ri(r,i,e,4.36,4.94,2,.19,3.81),r=Wa(r,i,e,.08,.84,3),s>1.5&&e>.9&&e<4.3){let h=(e/.42-bt(e/.42)-.5)*.42,u=mn(s-1.655,h,.11,6);r=u>0?Re(u,.03):0}let a=Hn(n,e-2.63,1.44,1.63);if(a<.006&&(r=Ai(r,a,.1,.08,-.05),a<-.1)){let l=e>2.9?vi(s-.98,e-3.8,.36,1):0;r+=l>0?Re(l,.04):Re(Mn(n,e,.14),.011)}let o=pn(2,n,e,.98,1.02,2.75,1.2);if(r=Un(r,o,Fn(n,e,.98,2.75),1,2,0),o<-.03){let l=z0(n,e-1,.25,0,.024);l=Ve(l,.075+o),l=Ve(l,.035-_e(e-2.75)),l=Ve(l,.03-s),r=qu(l,-.15),l>0&&(zs=1)}let c=Ti(s-1.22,e,1.02,2.8,.08,3);return c>-1&&(r=Ve(r,c)),r=cc(r,s,e,1.02,1.46,.14),r},{weight:1,tags:["window","screen","closed"]});Ht("bay_relief_panel","bay",(i,e)=>{let t=nt(i,4-i);if(t<.19)return Ui(t,e);let n=i-2,s=_e(n),r=0;r=Ri(r,i,e,4.42,4.94,5,.19,3.81),r=Ri(r,i,e,.08,.62,1,.19,3.81);let a=e-2.52,o=_e(a),c=Hn(n,a,1.64,1.74);if(c<.006&&(r=Ai(r,c,.13,.06,-.04),c<-.13))if(c>-.2)r+=Re(gs(s-1.64>o-1.74?e:i,-c-.165,.11,.03),.022);else{let l=Nt(n,a);if(l<.72)if(r+=.03*tt(1-l*l/.5184),l<.57)r+=Re(mn(n,a,.57,12),.07);else{let h=(l-.645)/.065;h*h<1&&(r+=Re(tt(1-h*h)*(.6+.4*is(ss(a,n)*40+h*2)),.04))}else{let h=l<1.04?wr(ss(a,n)*.86,l-.72,.3377,.32)*1.1:0;if(h<=0&&(h=vi(s-1.05,o-1.16,.44,1)),h<=0&&(h=mn(s,o-1.36,.19,8)),h<=0&&(h=mn(s-1.27,o,.19,8)),h<=0&&(h=vi(s-.46,o-1.34,.19,-1)),h<=0&&(h=vi(s-1.26,o-.5,.19,-1)),h<=0){let u=(s-.8)*.75-(o-.86)*.66,f=(s-.8)*.66+(o-.86)*.75,d=1-u*u/.004-f*f/.012;d>0&&(h=.8*tt(d))}r+=h>0?Re(h,.04):Re(Mn(n,a,.11),.009)}}return r},{weight:.8,tags:["panel","closed"]});Ht("bay_portal","bay",(i,e)=>{let t=nt(i,4-i);if(t<.19)return Ui(t,e);let n=i-2,s=_e(n),r=0;if(e>4.7&&e<4.94)return .015+.045*gt((e-4.7)/.12)+(e>4.83?Re(gs(n,e-4.88,.09,.03),.022):0);if(s>1.38&&e>.15&&e<4.65){let c=((e-.15)/.9-bt((e-.15)/.9)-.5)*.9,l=Hn(s-1.59,c,.17,.39);if(r=Ai(r,l,.045,.03,-.03),l<-.045){let h=mn(s-1.59,c,.12,6);r+=h>0?Re(h,.035):Re(vi(s-1.59,_e(c)-.24,.08,1),.02)}return r}if(e<.28)return e>.06&&(r=e<.17?.26*Pe(0,.012,1.36-s):.15*Pe(0,.012,1.3-s)),r*(1-.15*Pe(.03,0,nt(_e(e-.17),_e(e-.28))));if(e<3){if(s<1.14){let o=Hn(n,e-1.64,.62,1.36);if(o<0)r=-.18-1.1*Pe(0,.1,-o);else{let c=Mr(bt((s-.63)/.17),0,2);r=-.18+.09*c;let l=Ti(s-(.715+.17*c),e,.28,3,.07,(c&1)+1);l>-1&&(r=Ve(r,r+l))}}else{r=.05*Pe(0,.012,1.36-s);let o=H0(s-1.25,e,.28,3,.085,.045,1);o>-1&&(r+=o)}return r}if(e<3.38){if(s>1.36)return 0;let o=(e-3)/.38;return .09+(o<.16?.03*gt(o/.16):o>.84?.04*Hs((o-.84)/.16):Re(Al(n,e-3.19,.34,.12),.026)-.012)}let a=pn(0,n,e,.98,3.4,3.4,0);if(a>.24&&s<1.36){let o=mn(s-1.13,e-4.42,.17,6);r=-.02+(o>0?Re(o,.035):Re(Mn(n,e,.12),.01))}if(r=Un(r,a,Fn(n,e,.98,3.4),.9,2,1),a<-.03){let o=mn(n,e-3.42,.52,10);r+=o>0?Re(o,.06):Re(vi(s-.7,e-3.6,.19,1),.03)}return r},{weight:.6,tags:["portal","open"]});Ht("bay_rose","bay",(i,e)=>{let t=nt(i,4-i);if(t<.19)return Ui(t,e);let n=i-2,s=_e(n),r=0;r=Ri(r,i,e,4.48,4.94,1,.19,3.81),r=Wa(r,i,e,.1,1.42,1);let a=e-2.95,o=Hn(n,a,1.42,1.42);if(s>1.5&&e>1.5&&e<4.4){let u=s-1.655;_e(u)<.11&&(r=-.014+Re(gs(e,u,.16,.06),.03))}if(o<.006&&(r=Ai(r,o,.1,.08,-.05),o<-.1)){let u=mn(s-1.08,_e(a)-1.08,.27,8);r+=u>0?Re(u,.04):Re(Mn(n,a,.13),.011)}let c=.92,l=Nt(n,a),h=l-c;if(h<.3){let u=ss(a,n);if(r=Un(r,h,u*c,1,2,1),h<-.03)if(l<.22*c)r=-.19+Re(mn(n,a,.22*c,10),.07);else{let f=wl/10,d=(u/f-bt(u/f)-.5)*f,m=l*is(f*.5-_e(d)),x=Ve(Ve(.028-m,.27*c-l),l-.64*c),g=Nt(l*bi(d)-.68*c,l*is(d))-(.68*c*.309-.032),p=nt(x,g);r=qu(p,-.2),p>0&&(zs=1)}}return r},{weight:.7,tags:["window","rose","open"]});Ht("bay_oriel","bay",(i,e)=>{let t=nt(i,4-i);if(t<.19)return Ui(t,e);let n=i-2,s=_e(n),r=0;if(r=Ri(r,i,e,4.56,4.94,5,.19,3.81),s>1.1){let c=s-1.47,l=pn(1,c,e,.19,.5,3.5,1.5);if(r=Un(r,l,Fn(c,e,.19,3.5),.42,1,0),l<-.02){let u=((e-.5)/.5-bt((e-.5)/.5)-.5)*.5,f=mn(c,u,.14,6);f>0&&(r+=Re(f,.04))}else l>.13&&e>.1&&e<4.5&&(r+=Re(Mn(n,e,.14),.009));return r}let a=-9;if(e>=1.25&&e<3.85){if(s<1){let c=.44*(1-.66*Pe(.36,1.02,s));if(a=c,e<1.42)a=c+.05*gt((e-1.25)/.17)+.02;else if(e>3.62)a=c+Nn(e-3.62,Qg)*.7,e<3.72&&(a+=.025*na(n,.1,.5));else if(e<1.9){let l=Hn(_e(s-.36)-.36<0?s-0:s-.72,e-1.66,s<.36?.3:.16,.18);a=c+Ai(0,l,.035,.02,-.02)+(l<-.035?Re(Mn(n,e,.1),.01):0)}else{let l,h,u;s<.42?(l=pn(2,n,e,.25,1.98,2.85,.45),h=Fn(n,e,.25,2.85),u=.45):(l=pn(2,s-.71,e,.13,1.98,2.85,.35),h=Fn(s-.71,e,.13,2.85),u=.36),a=c+Un(0,l,h,u,0,0),l>u*.275&&e>3&&(a+=Re(Mn(n,e,.1),.01)-.008)}a*=Pe(0,.012,1-s+.004)}}else if(e>=.3&&e<1.25){let c=(e-.3)/.95,l=.16+.86*Hs(c);if(s<l){let h=c*5,u=h-bt(h);a=.44*(1-.66*Pe(.36,1.02,s/l))*(.2+.8*tt(c))+.03*gt(u)+Re(u>.2&&u<.8?.6*_e(bi(s/l*9)):0,.014),a*=Pe(0,.015,l-s+.004)}}else if(e>=3.85&&e<4.44){let c=(e-3.85)/.59,l=1.08*(1-c*c)*(1-.32*is(Sr*c))+.03;if(s<l){let h=s/l;a=.5*(1-.66*Pe(.36,1.02,h))*(1-.78*c)+Re(B0(n,e,.16),.02)*(1-.6*h)+(c<.1?.03*gt(c/.1):0),a*=Pe(0,.015,l-s+.004)}}a>-1&&(r=Ve(r,a));let o=1-n*n/.0064-(e-4.47)*(e-4.47)/.0081;return o>0&&(r=Ve(r,.12*tt(o))),o=1-n*n/.0121-(e-.24)*(e-.24)/.0144,o>0&&(r=Ve(r,.11*tt(o))),r},{weight:.7,tags:["window","oriel","open"]});Ht("bay_damaged","bay",(i,e)=>{let t=nt(i,4-i);if(t<.19)return Ui(t,e);let n=i-2,s=_e(n),r=ks,a=0;a=Ri(a,i,e,4.4,4.94,5,.19,3.81),a=Wa(a,i,e,.08,.92,0);let o=Hn(n,e-2.66,1.44,1.56);if(o<.006&&(a=Ai(a,o,.1,.08,-.05),o<-.1)){let u=e>3?mn(s-1.05,e-3.82,.27,8):0;a+=u>0?Re(u,.04):Re(Mn(n,e,.17),.011)}let c=pn(0,n,e,.72,1.2,2.9,0);if(a=Un(a,c,Fn(n,e,.72,2.9),1,0,0),!(n>0&&e>1.78+.12*gi(i*23,1.5,r)&&e<2.66)){let u=Ti(s-1.1,e,1.2,2.92,.085,1);u>-1&&(a=Ve(a,u))}a=cc(a,s,e,1.2,1.36,.13),ta(i,e,.42,.86,r+50);let h=Pe(1.5,.15,Nt(i-3.05,(e-3.75)*.8))*.75+Pe(.9,.1,Nt(i-1,e-1.5))*.5+Ni*.5;if(h>.92&&a>-.9?a=-.3-.9*Pe(0,.07,xi):h>.66&&a>-.5?(a=-.26+.1*gi(i*9,e*9,r+51)+.05*gi(i*27,e*27,r+52)-.05*Ni,zs=0,ji=0):h>.56&&(a+=.035*Pe(0,.012,xi)),e>.95){let u=2.86+.22*is(e*1.3)+(gi(e*2.5,3.1,r)-.5)*.5+(gi(e*12,7.7,r)-.5)*.07;a-=.1*Pe((.012+.03*gi(e*4,1.2,r))*2,0,_e(i-u))*Pe(.95,1.5,e)}return a},{weight:.5,chip:.7,tags:["window","ruin","open"]});Ht("bay_gallery","bay",(i,e)=>{let t=nt(i,4-i);if(t<.19)return Ui(t,e);let n=i-2,s=0;if(s=Ri(s,i,e,4.28,4.94,4,.19,3.81),e<.34)return e>.06?Nn(e-.06,q0):0;if(e>2.42&&e<2.64)return .02+.06*gt((e-2.42)/.13)+Re(gs(n,e-2.6,.09,.028),.02);let r=Mr(bt((i-.2)/.9),0,3),a=i-(.65+.9*r),o=_e(a);if(e<2.42){let c=pn(3,a,e,.31,.62,1.72,0);if(c>.12){let h=mn(o-.45,e-2.18,.14,6);s=h>0?Re(h,.035):e>1.75?Re(Mn(n,e,.11),.01)-.012:0}if(s=Un(s,c,Fn(a,e,.31,1.72),.45,1,0),c<0){let h=r&1?Va(Xu,a,e,.66,1.12)*1.25:Va(W0,a,e,.64,1.24)*1.5;h>0&&(s=Ve(s,Tl(.45)+h*1.25))}let l=Ti(o-.45,e,.4,1.76,.052,2);return l>-1&&(s=Ve(s,l)),s}if(e<4.28){let c=pn(1,a,e,.27,2.95,3.6,1.5);if(c>.12&&e>3.6&&(s=-.012+Re($g(n,e,.13),.014)),s=Un(s,c,Fn(a,e,.27,3.6),.45,2,0),c<-.02){let h=z0(a,e-2.95,.15,1,.021);h=Ve(h,.045+c),s=qu(h,-.09),h>0&&(zs=1)}let l=H0(o-.45,e,2.66,4.26,.07,.04,1);l>-1&&(s=Ve(s,l)),s=cc(s,o,e,2.95,.37,.08)}return s},{weight:.9,tags:["niche","figure","screen","closed"]});Ht("bay_tracery_quad","bay",(i,e)=>{let t=nt(i,4-i);if(t<.19)return Ui(t,e);let n=i-2,s=_e(n),r=0;r=Ri(r,i,e,4.22,4.94,4,.19,3.81);let a=Hn(n,e-2.62,1.72,1.4);if(a>0&&a<.08&&e>1.2&&(r=.02+Re(gt(a/.08)*(.65+.35*is((i+e)*80)),.05)),a<=0&&e>.4){let o=Mr(bt(n/.84),-2,1),c=n-(o+.5)*.84,l=pn(2,c,e,.33,.5,2.75,.6),h=Mr(Math.round(n/.84),-1,1),u=_e(n-.84*h),f=_e(e-3.56),d=_e(n-.84*Mr(Math.round(n/.84),-2,2)),m=nt(Nt(u-.135,f)-.14,Nt(u,f-.135)-.14),x=nt(l,m);r=-.05+(x>.11?Re(Mn(n,e,.09),.012):0),r=Un(r,x,l<m?Fn(c,e,.33,2.75):ss(n-.84*h,e-3.56)*.28,.4,0,0);let g=Ti(d,e,1.26,2.8,.062,0);g>-1&&(r=Ve(r,g-.06))}if(e<1.28)if(e<.4){let o=(e-.06)/.34,c=Sl(s-.42,o,.09,.27);c<-1&&(c=Sl(s-1.26,o,.09,.27)),c>-1?r=Ve(r,c):o>0&&(r=.012+Re(Mn(n,e,.13),.011))}else{let o=G0(s,n,e-.4,1.8,.3);o>-1&&(r=Ve(r,o))}return r},{weight:1.1,tags:["window","balcony","open"]});Ht("bay_registers","bay",(i,e)=>{let t=nt(i,4-i);if(t<.19)return Ui(t,e);let n=i-2,s=0;if(e<.34)return e>.06?Nn(e-.06,q0):0;if(s=Ri(s,i,e,1.7,2.02,1,.19,3.81),s=Ri(s,i,e,3.4,3.74,2,.19,3.81),s=Wa(s,i,e,3.8,4.92,1),e>.38&&e<1.68){let r=Hn(n,e-1.03,1.76,.63);if(s=Ai(s,r,.05,.03,-.05),r<-.05){let o=n-.7*Mr(Math.round(n/.7),-2,2),c=Va(W0,o,e,.47,1.08)*1.45;if(c>0)s=Ve(s,-.05+c);else{let l=Ti(_e(o)-.35,e,.45,1.62,.035,2);l>-1?s=Ve(s,-.05+l):s+=Re(Mn(n,e,.09),.008)}}}else if(e>2.06&&e<3.36){let r=e-2.71,a=Hn(n,r,1.76,.63);if(s=Ai(s,a,.05,.03,-.04),a<-.05){let o=n-1.17*Mr(Math.round(n/1.17),-1,1),c=mn(o,r,.5,12);if(c>0)s+=Re(c,.065)+.02;else{let l=vi(_e(o)-.585,_e(r)-.36,.2,1);s+=l>0?Re(l,.03):Re(Mn(n,r,.09),.008)}}}return s},{weight:.8,tags:["panel","figure","closed"]});function X0(i,e,t,n,s){ta(i,e,n,s,ks+4);let r=Pe(0,.07,xi);return t-.05*(1-Pe(0,.04,xi))+r*(.012+.03*(gi(i*8,e*8,ks+5)-.4)*(.4+Ni)+.012*(Ni-.5))}Ht("base_watergate","base",(i,e)=>{let t=nt(i,4-i);if(t<.3)return ju(t,e);ji=.35;let n=i-2,s=_e(n),r=Nn(e,Rl),a=1.12,o=2.15,c=pn(0,n,e,a,-1,o,0),l;if(c<0)return nt(r,.12)-.04-1.4*Pe(.03,.2,-c)+.05*gt(-c/.06);let h=e-o,u=Sr/11,f=h>0?ss(n,h):0,d=h>0&&_e(f)<u*.5;if(c<(d?.56:.42)){let x;if(h>0){let p=(f/u+.5-bt(f/u+.5)-.5)*u;x=(u*.5-_e(p))*(a+c)}else{let p=e/.46-bt(e/.46);x=nt(p,1-p)*.46}let g=nt(x,nt(c+.02,(d?.56:.42)-c));if(l=Ve(r,.09)+.02+.07*Pe(0,.05,g)+.02*(gi(i*9,e*9,ks+6)-.5)*Pe(0,.05,g),d){l+=.05*Pe(0,.05,g);let p=1-n*n/.012-(h-a-.27)*(h-a-.27)/.03;p>0&&(l+=Re(tt(p)*(.7+.3*bi(n*90)),.06))}return l}if(e>3.3&&e<3.72){let x=(e-3.3)/.42;return r+(x<.15?.03*gt(x/.15):x>.85?.03*gt((x-.85)/.15):-.01+Re(oc(n,e-3.51,.36,.085),.03))}l=X0(i,e,r,.46,.9);let m=V0(s-1.48,e-1.42,.1);return m>0&&(l=Ve(l,r+m)),l},{weight:1,chip:.76,tags:["gate","open"]});Ht("base_rusticated","base",(i,e)=>{let t=nt(i,4-i);if(t<.3)return ju(t,e);ji=.35;let n=i-2,s=_e(n),r=Nn(e,Rl);if(e>3.08&&e<3.72){let u=(e-3.08)/.64;return r+(u<.12?.035*gt(u/.12):u>.88?.035*gt((u-.88)/.12):-.012+Re(Al(n,e-3.4,.6,.22),.032))}let a=X0(i,e,r,.46,.95),o=pn(0,n,e,.3,.62,1.22,0);if(o<.2&&(a=r+Un(0,o,Fn(n,e,.3,1.22),.7,0,3)+.03*Pe(.2,.17,o),o<0)){let u=(n/.15-bt(n/.15)-.5)*.15;_e(u)<.022&&(a=Ve(a,r-.12+tt(484e-6-u*u)))}let c=V0(s-1.05,e-1.52,.11);c>0&&(a=Ve(a,r+c));let l=pn(1,s-1.05,e,.2,2.1,2.55,1.4);if(l<.13&&(a=r+Un(0,l,Fn(s-1.05,e,.2,2.55),.42,1,0),l<0)){let u=Va(Xu,s-1.05,e,2.12,.62);u>0&&(a=Ve(a,r+Tl(.42)+u*1.5))}let h=mn(n,e-2.5,.3,10);return h>0&&(a=r+.03+Re(h,.06)),a},{weight:1.3,chip:.76,tags:["closed"]});Ht("base_low_arcade","base",(i,e)=>{let t=nt(i,4-i);if(t<.3)return ju(t,e);ji=.5;let n=i-2,s=_e(n),r=Nn(e,Rl),a=r;if(e>2.16&&e<3.72){let u=(n/.85-bt(n/.85)-.5)*.85,f=Hn(u,e-2.94,.36,.7);if(a=r+Ai(0,f,.07,.04,-.035),f<-.07){let d=mn(u,e-2.94,.27,8);a+=d>0?Re(d,.05):Re(Ve(vi(_e(u)-.17,_e(e-2.94)-.46,.11,1),0),.03)+Re(Mn(u,e,.085),.006)}return a}let o=n-1.1*Mr(Math.round(n/1.1),-1,1),c=pn(0,o,e,.42,-1,1.5,0);if(c>.19&&e>1.2){let h=Nt(s-.55,e-1.86)/.1;a=.19+(h<1?Re(tt(1-h*h),.05):0),e>1.98&&(a=Ve(r,.09)+.04*gt((e-1.98)/.18))}a=Un(a,c,Fn(o,e,.42,1.5),.7,0,3)+(c<.19?.21:0)*Pe(-.12,-.02,c);let l=Ti(s-.55,e,.1,1.52,.12,3);return l>-1&&(a=Ve(a,.1+l)),a},{weight:1,chip:.76,tags:["arcade","open"]});Ht("base_steps_door","base",(i,e)=>{let t=nt(i,4-i);if(t<.3)return ju(t,e);ji=.35;let n=i-2,s=_e(n),r=Nn(e,Rl);if(e>3.3&&e<3.72){let h=(e-3.3)/.42;return r+(h<.15?.03*gt(h/.15):h>.85?.03*gt((h-.85)/.15):-.01+Re(wr(n,e-3.37,.16,.3),.03))}let a=X0(i,e,r,.46,.9),o=pn(1,n,e,.55,.95,2.25,1.4);if(o<.3&&(a=r+Un(0,o,Fn(n,e,.55,2.25),1,0,1)+0,o<0&&(a+=.1*Pe(-.02,-.1,o)*0)),e<.97&&e>.12){let h=bt((.97-e)/.2),u=.8+.09*h,f=nt(.6,.36+.09*h);if(s<u){let d=(.97-e)/.2-h;a=Ve(a,f*Pe(0,.015,u-s+.004)*(1-.06*Pe(.12,0,d))-.02*Pe(.9,1,d))}}let c=Hn(s-1.22,e-2.62,.17,.23);if(c<.1&&(a=r+.05*Pe(.1,.07,c)-.11*Pe(.05,0,c),c<0)){let h=Ve(z0(s-1.22,e-2.62,.17,2,.02),.03+c);a=r+qu(h,-.08)}let l=V0(s-1.22,e-1.48,.1);return l>0&&(a=Ve(a,r+l)),a},{weight:.8,chip:.76,tags:["door","steps","open"]});function qa(i){return(e,t)=>{let n=nt(e,4-e),s=DS(n,t);return n<.124?s:Ve(i(e-2,t,e),s)}}var OS=[.08,0,.03,.03,.08,4,.03,.03,.22,0,.04,.04,.06,2,.05,.1,.14,0,.12,.12,.08,1,.14,.24,.14,0,.34,.34,.1,3,.34,.42,.06,0,.42,.42,.04,5,.42,.36];Ht("band_cornice_dentil","band",qa((i,e)=>{let t=Nn(e,OS);if(e>.17&&e<.37)t+=Re(wr(i,e-.17,.11,.2),.022);else if(e>.44&&e<.58)t+=.075*na(i,.13,.55)*Pe(.44,.455,e)*Pe(.58,.565,e);else if(e>.58&&e<.66){let n=(i/.1-bt(i/.1)-.5)*.1,s=1-n*n/.0014-(e-.625)*(e-.625)/.0012;s>0&&(t+=Re(tt(s),.022))}else e>.67&&e<.79&&(t+=Re(oc(i,e-.73,.15,.028),.014));return t}),{weight:1.2,tags:["cornice"]});Ht("band_bracket_cornice","band",qa((i,e,t)=>{let n=t-.5*Math.round(t/.5);if(e>.68)return e<.9?.36+.08*Hs((e-.68)/.1)+(e>.8?Re(gs(i,e-.85,.08,.03),.02):0):Qr(.44,.34,(e-.9)/.1);if(e<.12)return .03+.05*gt(e/.12);let s=Sl(n,(e-.12)/.56,.085,.36);if(s>-1)return s+.02;let r=mn(_e(n)-.25,e-.42,.13,8);return .03+(r>0?Re(r,.04):Re(Mn(i,e,.07),.006))-.02*Pe(.14,.17,e)*Pe(.66,.63,e)}),{weight:1.2,tags:["cornice"]});Ht("band_frieze_vine","band",qa((i,e)=>e<.1?.03+.05*gt(e/.1):e>.8?e<.87?.04+Re(gs(i,e-.835,.09,.032),.028):.05+.09*Hs((e-.87)/.08)-.04*Pe(.96,1,e):.025-.015*Pe(.1,.115,e)*Pe(.8,.785,e)+Re(Al(i,e-.45,.62,.31),.04)),{weight:1,tags:["frieze"]});Ht("band_balcony","band",qa((i,e)=>e<.1?.04+.11*na(i,.25,.42)*(.4+.6*e/.1):e>.955?.3:Ve(.05,G0(0,i,e-.1,9,.34))),{weight:.8,tags:["balcony"]});Ht("band_string_guilloche","band",qa((i,e)=>e<.2?.02+.08*El(e/.2)+(e<.1?Re(na(i,.07,.5),.012):0):e<.3?.1+.05*gt((e-.2)/.1):e<.7?.09+Re(oc(i,e-.5,.44,.105),.035):e<.8?.1+.05*gt((e-.7)/.1):Qr(.1,.03,ea((e-.8)/.2))),{weight:1,tags:["string"]});Ht("band_petal_cornice","band",qa((i,e)=>e<.1?.035+Re(gs(i,e-.05,.1,.04),.03):e<.5?.05+.21*ea((e-.1)/.4)+Re(wr(i,e-.1,.2,.4),.045):e<.58?.29:e<.72?.28+.07*na(i,.14,.55)*Pe(.58,.595,e)*Pe(.72,.705,e):e<.9?.3+.12*Hs((e-.72)/.18):Qr(.42,.34,(e-.9)/.1)),{weight:1,tags:["cornice"]});Ht("band_corbel_arcade","band",qa((i,e,t)=>{if(e>.66)return e<.74?.24+.06*gt((e-.66)/.08):e<.92?.26+.12*Hs((e-.74)/.12):Qr(.38,.3,(e-.92)/.08);let n=t-.5*Math.round(t/.5-.5)-.25,s=_e(n),r=pn(0,n,e,.17,.22,.4,0);if(e<.22){let a=s-.25,o=e/.22;return _e(a)<.08*(.4+.6*o)?.03+.19*o*tt(o)*Pe(0,.02,.08*(.4+.6*o)-_e(a)+.004):.02}if(r<0){let a=Nt(n,e-.42)/.075;return .06+.02*Pe(0,.05,-r)*-1+(a<1?Re(tt(1-a*a),.045):0)}return .22-.03*Pe(.035,.05,r)*Pe(.075,.06,r)*0+.025*gt(r/.045)}),{weight:.9,tags:["cornice"]});var Yu=[.1,0,.16,.16,.06,4,.16,.03,.14,2,.16,.06],BS=[.06,1,.06,.14,.08,0,.14,.14,.04,5,.14,.08];Ht("cap_parapet_pierced","cap",(i,e)=>{let t=nt(i,4-i);if(t<.165)return Cl(t,e);let n=i-2,s=_e(n);if(e<.3)return Nn(e,Yu);if(e>1.2){let l=Nt(n,e-1.5)/.13;if(l<1)return .06+.13*tt(1-l*l);let h=.05+.05*gt((e-1.2)/.1)+(e>1.62?.03*gt((e-1.6)/.1)-.02:0);return e<1.74&&s<h?.06+tt(h*h-n*n):NaN}if(e>1.02)return Nn(e-1.02,BS)+(e<1.08?0:Re(gs(n,e-1.12,.1,.035),.012));let r=.52,a=_e(((i-.18)/r-bt((i-.18)/r)-.5)*r),o=_e(e-.66),c=nt(nt(Nt(a-.1,o)-.1,Nt(a,o-.1)-.1),Nt(a-.26,o-.27)-.05);return c<0?NaN:(zs=.6,.06+.03*gt(c/.04)+.02*si(.035-nt(e-.3,1.02-e),.006))},{weight:1,tags:["parapet"]});function eb(i,e){let t=i-2;if(e<.3)return Nn(e,Yu);if(e<.8){if(e>.7)return .05+.06*gt((e-.7)/.1);let c=k0(t,e-.5,.364,.15);return .05-.015*Pe(.33,.345,e)*Pe(.69,.675,e)+Re(c,.03)}let n=.728,s=((i-.18)/n-bt((i-.18)/n)-.5)*n,r=pn(2,s,e,.25,.7,1.28,.5);if(r>0)return NaN;let a=.05+.035*gt(-r/.06)-.02*Pe(.06,.08,-r),o=_e(s)/.09+_e(e-1.16)/.2;return o<1&&(a+=Re(1-o*o,.035)),a}Ht("cap_crenel","cap",(i,e)=>{let t=nt(i,4-i);return t<.165?Cl(t,e):eb(i,e)},{weight:1.2,tags:["parapet","crenel"]});Ht("cap_kiosk","cap",(i,e)=>{let t=nt(i,4-i);if(t<.165)return Cl(t,e);let n=i-2,s=_e(n),r=NaN;if(e<.3)r=Nn(e,Yu);else if(e<1)if(e>.88)r=.06+.07*gt((e-.88)/.12);else{let o=((s-.92)/.6-bt((s-.92)/.6)-.5)*.6,c=Hn(o,e-.59,.24,.23);if(r=.05+Ai(0,c,.05,.03,-.025),c<-.05){let l=mn(o,e-.59,.15,8);r+=l>0?Re(l,.035):0}}if(s<.96){let a=-9;if(e<1.26){if(s<.74&&e>.22){if(e<.36)a=.26;else{let c=pn(3,n,e,.36,.36,.86,0);if(a=.14+Un(.03,c,Fn(n,e,.36,.86),.5,1,0),c>.14&&(a+=Re(Mn(n,e,.08),.01)),c<0){let l=Va(Xu,n,e,.37,.6);l>0&&(a=Ve(a,.14+Tl(.5)+l*1.3))}}let o=Ti(s-.6,e,.36,1.26,.07,1);o>-1&&(a=Ve(a,.16+o)),a*=Pe(0,.012,.74-s+.004)}}else if(e<1.38){let o=(e-1.26)/.12,c=.94-.14*o;s<c&&(a=(.44-.12*o)*Pe(0,.02,c-s+.004)+.02*na(n,.08,.5)*(o<.3?1:0))}else if(e<1.86){let o=(e-1.38)/.48,c=o<.12?.52:.6*tt(1-o*o)*(1+.12*is(Sr*o));if(s<c){let l=s/c;a=.1+.26*tt(1-l*l)*(1-.3*o)+(o<.12?.02:Re(B0(n,e,.13),.016)*(1-.5*l))}}else{let o=1-n*n/.0036-(e-1.9)*(e-1.9)/.0036,c=1-n*n/.001-(e-1.96)*(e-1.96)/.0016;o>0?a=.1+.06*tt(o):c>0&&(a=.1+.03*tt(c))}a>-1&&(r=r===r?Ve(r,a):a)}return r},{weight:.6,tags:["kiosk","dome"]});Ht("cap_ruin_wall","cap",(i,e)=>{let t=nt(i,4-i);if(t<.165)return Cl(t,e);ji=0;let n=ks;if(e<.3)return Nn(e,Yu);ta(i,e-.3,.3,.62,n+60);let s=.15+1.75*gi(yl*.85+3.3,.5,n+61)*(.55+.45*gi(yl*2.7,9.1,n+62));if(Ml>s-.05+Ni*.2)return NaN;let r=Ml+.3>s-.3,a=.05+(Ni-.5)*(r?.07:.02)-.02*(1-Pe(0,.03,xi))-.012*(1-Pe(0,.07,xi));return e>.86&&e<1.02&&(a+=.07*gt((e-.86)/.16)),a},{weight:.7,chip:.66,tags:["ruin"]});Ht("cap_ruin_crenel","cap",(i,e)=>{let t=nt(i,4-i);if(t<.165)return Cl(t,e);let n=ks,s=eb(i,e);if(s!==s)return NaN;if(e>.3){ta(i,e-.3,.25,.5,n+60);let r=.25+2.2*gi(yl*.8+1.7,.5,n+61)-1.3*Pe(.8,.1,_e(yl-1.35));if(Ml>r+Ni*.15)return NaN;Ml+.25>r-.25&&(s+=(Ni-.5)*.05-.015*(1-Pe(0,.03,xi)))}return s},{weight:.7,chip:.66,tags:["ruin","crenel"]});var j0=i=>.26*si(_e(i-.5)-.42,.01),tb=[.25,0,.26,.26,.08,4,.26,.04,.12,3,.26,.17,.1,0,.17,.17],kS=[.07,4,.16,.05,.26,3,.15,.3,.06,1,.3,.34,.16,0,.26,.26];Ht("pier_cluster","pier",(i,e)=>{let t=i-.5,n=_e(t),s=.06*si(n-.45,.008);if(e<.55){let h=Nn(e,tb);if(e<.25){let u=_e(n-.21)/.13+_e(e-.125)/.085;u<1&&(h-=Re(1-u*u,.03))}return Ve(s,h*si(n-.42,.01))}if(e>4.45){let h=e-4.45,u=Nn(h,kS);return h>.07&&h<.33&&(u+=Re(wr(t,h-.07,.21,.27),.04)),Ve(s,u*si(n-.42,.01))}let r=(e-.55)/3.9,a=(1-.1*r*r+.02*is(Sr*r))*(1+.16*gt((e-2.42)/.16)),o=.17*a,c=.1*a,l=n-.3;return _e(l)<c&&(s=Ve(s,.05+.3*c+tt(c*c-l*l))),n<o&&(s=Ve(s,.06+.3*o+tt(o*o-t*t)-.012*(.5+.5*bi(t/o*9.5)))),s},{weight:1.2,end:j0,tags:["column"]});Ht("pier_pilaster","pier",(i,e)=>{let t=i-.5,n=_e(t),s=0;if(e<.9){if(s=(Nn(e,tb)*0+(e<.14?.26:e<.22?.22+.04*gt((e-.14)/.08):e>.78?.22+.04*Hs((e-.78)/.08)-.06*Pe(.86,.9,e):.21))*si(n-.42,.01),e>.24&&e<.76){let a=Hn(t,e-.5,.33,.22);if(s+=Ai(0,a,.04,.02,-.025),a<-.04){let o=mn(t,e-.5,.17,8);s+=o>0?Re(o,.04):Re(vi(n-.25,e-.5,.07,1),.02)}}return s}if(e>4.3){let r=e-4.3;if(r>.54)return .26*si(n-.42,.01);if(r<.08)return(.14+.04*gt(r/.08))*si(n-.36,.01);let a=.34+.08*ea((r-.08)/.4);s=(.15+.08*ea((r-.08)/.46))*si(n-a,.01);let o=vi(n-.24,r-.34,.17,1);return s+=o>0?Re(o,.05):Re(wr(t,r-.08,.16,.3),.03),s}if(s=.13*Pe(0,.02,.36-n),n<.31){let r=bi(t/.31*Sr*5),a=Pe(.02,.12,nt(e-.9,4.3-e));e<2.1?s-=a*(r>0?.008*tt(r):.02*tt(-r))*.9:s-=a*(r>0?.026*tt(r):0)}return s},{weight:1,end:j0,tags:["pilaster"]});Ht("pier_banded","pier",(i,e)=>{let t=i-.5,n=_e(t),s=.05*si(n-.45,.008);if(e<.3||e>4.74)return Ve(s,.26*si(n-.42,.01));let r=.24,a=0,o=0;if(e<.52)r=.25+.07*gt((e-.3)/.14)+.04*gt((e-.42)/.1);else if(e>4.4)o=(e-4.4)/.34,r=.22+.16*o*o,a=2;else{let u=(e-.52)/.485,f=u-bt(u);(bt(u)&1)===1?(r=.24+.022*Pe(0,.06,f)*Pe(1,.94,f),a=3,o=(f-.5)*.485):a=1}if(n>=r)return s;let c=t/r,l=Math.asin(c)*r,h=.05+.25*r+r*tt(1-c*c);return a===1?h-=.014*(.5+.5*bi(c*8+e*7)):a===3?h+=Pe(.06,.12,.2425-_e(o))*Re(k0(l,o,.25,.1),.022)*(1-c*c):a===2&&(h+=Re(wr(l,o*.34,.15,.34),.04)),Ve(s,h)},{weight:.8,end:j0,tags:["column"]});Ht("plain_ashlar","plain",(i,e)=>{ji=1.7;let t=i-2;ta(i,e,U0,O0,ks);let n=.005*Pe(0,.05,xi)*Ni+(Ni>.78?.03*(gi(i*9,e*9,ks+5)-.35)*Pe(0,.07,xi):0);e<.72&&(n+=.05*Pe(.72,.62,e));let s=Hn(t-.6,e-3.1,.07,.5);return s<.14&&(n=s<0?-.13-1.1*Pe(0,.05,-s):n-.13*Pe(.14,0,s)),n},{weight:1.5,ch:.38,bl:.9,tags:["wall"]});Ht("plain_putlog","plain",(i,e)=>{ji=1.6;let t=ks;ta(i,e,U0,O0,t);let n=xi,s=Ni,r=.004*Pe(0,.05,n)*s,a=s*.55+.6*gi(i*.8+2,e*.8,t+70);a>.8?(r=-.2+.08*gi(i*10,e*10,t+71)+.04*gi(i*29,e*29,t+72)-.05*s,ji=0):a>.72&&(r+=.03*Pe(0,.012,n));let o=pn(0,i-1.35,e,.72,.4,1.9,0);if(o<.24&&e>.4)if(o>0){let u=e-1.9,f=u>0?ss(i-1.35,u):0,d=.2,m=u>0?(f/d-bt(f/d)-.5)*d*(.72+o):(e/.14-bt(e/.14)-.5)*.14;r=.012+.012*Pe(0,.02,nt(nt(o,.24-o),_e(_e(m)-(u>0?d*(.72+o):.14)*.5))),ji=0}else ta(i,e,.19,.42,t+75),r=-.035+.012*Ni*Pe(0,.03,xi)-.006*(1-Pe(0,.012,xi)),ji=0;let c=((i-.05)/1.3-bt((i-.05)/1.3)-.5)*1.3,l=((e-.2)/1.25-bt((e-.2)/1.25)-.5)*1.25,h=Hn(c,l,.065,.075);return h<.03&&(r=nt(r,h<0?-.1-.25*Pe(0,.04,-h):r-.02*Pe(.03,0,h))),r},{weight:1,ch:.34,bl:.8,chip:.74,tags:["wall","ruin"]});Ht("plain_blocks_oculus","plain",(i,e)=>{ji=2.2;let t=ks;ta(i,e,U0,O0,t);let n=(Ni-.5)*.05+.014*Pe(0,.09,xi)-.012*(1-Pe(0,.035,xi))+.02*(gi(i*6,e*6,t+5)-.5)*Pe(0,.08,xi);n+=.12*Pe(1.34,1.3,e)+.12*Pe(.7,.66,e);let s=Nt(i-2.55,e-3.2),r=s-.24;if(r<.17)if(r<0)n=-.05-1.15*Pe(0,.1,-r);else{let a=ss(e-3.2,i-2.55),o=wl/9,c=_e(a/o-bt(a/o)-.5)*o*s;n=.035*Pe(.17,.15,r)+.012-.03*Pe(.012,0,nt(c,r)),ji=0}return n},{weight:.8,ch:.5,bl:1.1,chip:.72,tags:["wall","ruin","open"]});var CT=Object.keys(Ku);var oa=new URLSearchParams(location.search),hb=oa.has("hold"),_i=i=>document.getElementById(i),ca=_i("world"),nb=document.querySelector("#bar i"),uc=(i,e)=>{nb&&(nb.style.width=Math.round(i*100)+"%"),e&&_i("go")&&(_i("go").textContent=e)};(Zt||navigator.maxTouchPoints>0)&&document.body.classList.add("touch");var Tn=new Au({canvas:ca,antialias:!1,powerPreference:"high-performance",alpha:!1,stencil:!1,depth:!1});Tn.outputColorSpace=Qn;Tn.toneMapping=es;Tn.info.autoReset=!1;var ja=+(oa.get("res")||1),Bi=new $i,Gt=new Pn(56,1,.15,6e3),ub=new Ea(x0,1);ub.position.copy(Xr);Bi.add(ub);fn.slNoise.value=Rg();uc(.04,"Reading the charts");var Fl=Sg(Ku),Ll=wg(Fl.colliders),zS=(async()=>{try{let i=await fetch(mr+"world/probes.json").then(n=>n.json()),e=new Uint8Array(await ol("world/probes.bin")),t=i.nx*i.ny*i.nz*4;return["slP0","slP1","slP2","slP3"].forEach((n,s)=>{let r=new Br(e.subarray(s*t,(s+1)*t),i.nx,i.ny,i.nz);r.format=bn,r.minFilter=r.magFilter=Bt,r.wrapS=r.wrapT=r.wrapR=Wn,r.unpackAlignment=1,r.needsUpdate=!0,fn[n].value=r}),fn.slPMin.value.set(i.x0-i.dx/2,i.y0-i.dy/2,i.z0-i.dz/2),fn.slPInv.value.set(1/(i.nx*i.dx),1/(i.ny*i.dy),1/(i.nz*i.dz)),fn.slPScale.value=i.scale,fn.slPOn.value=oa.has("noprobe")?0:1,i}catch(i){return console.warn("no probes",i),null}})(),HS=await Ag(i=>uc(.05+i*.3,"Quarrying stone")),Ki=await Pg(Bi,Fl,HS,i=>uc(.35+i*.3,"Raising the city")),ib=await zS;ib&&(Ki.sky.material.uniforms.uRot.value=ib.skyRot);uc(.7,"Stepping the mast");var vs=await kg();Bi.add(vs.group);vs.group.rotation.order="YXZ";vs.group.traverse(i=>{if(i.isMesh){i.layers.enable(3),i.frustumCulled=!1;for(let e of Array.isArray(i.material)?i.material:[i.material])e.isMeshStandardMaterial&&Na(e,{key:"boat"})}});var qe=new Hu(Ll,ll,vs.dims),Oi=Yg(),K0=!1,nf=[];{let i=(()=>{let t=document.createElement("canvas");t.width=t.height=64;let n=t.getContext("2d"),s=n.createRadialGradient(32,32,0,32,32,32);return s.addColorStop(0,"rgba(255,220,160,1)"),s.addColorStop(.25,"rgba(255,170,80,.45)"),s.addColorStop(1,"rgba(255,120,30,0)"),n.fillStyle=s,n.fillRect(0,0,64,64),new Ts(t)})(),e=await La("wooden_lantern_01").catch(()=>null);for(let t of Fl.lanterns){let n=new un;if(n.position.set(t.x,t.y,t.z),e){let a=e.clone(!0);a.scale.setScalar(1.6),a.traverse(o=>{o.isMesh&&(o.material.transparent?o.visible=!1:Na(o.material,{key:"prop"}))}),n.add(a)}let s=new kt(new Rs(.09,10,8),new Ci({color:new at(0,0,0)}));s.position.y=.3,n.add(s);let r=new Dc(new Lo({map:i,blending:Hr,depthWrite:!1,transparent:!0,color:new at(0,0,0)}));r.position.y=.3,r.scale.setScalar(2.6),n.add(r),Bi.add(n),nf.push({...t,core:s,glow:r,lit:0,on:!1})}}var fb=(()=>{let i=Zt?5e3:16e3,e=new Float32Array(i*3),t=new Float32Array(i);for(let o=0;o<i;o++)e[o*3]=Math.random()*70,e[o*3+1]=Math.random()*30,e[o*3+2]=Math.random()*70,t[o]=Math.random();let n=new Jt;n.setAttribute("position",new zt(e,3)),n.setAttribute("aS",new zt(t,1));let s=new on({transparent:!0,depthWrite:!1,blending:Hr,uniforms:{...fn,uPx:{value:1}},vertexShader:`uniform highp sampler2DShadow slFar; uniform mat4 slFarMat; uniform float slTime; uniform vec3 slSunDir; uniform float uPx; attribute float aS; varying float vA;
      void main(){ vec3 p = position + vec3(sin(slTime * 0.21 + aS * 40.0), sin(slTime * 0.17 + aS * 70.0) * 0.6 - slTime * 0.02, cos(slTime * 0.19 + aS * 55.0)) * 0.9;
        p = mod(p - cameraPosition + vec3(35.0, 6.0, 35.0), vec3(70.0, 30.0, 70.0)) + cameraPosition - vec3(35.0, 6.0, 35.0); if (p.y < 0.1) p.y = 0.1 + aS * 3.0;
        vec4 c = slFarMat * vec4(p, 1.0); float vis = texture(slFar, c.xyz); vec4 mv = viewMatrix * vec4(p, 1.0); float d = -mv.z;
        vA = vis * smoothstep(0.6, 3.0, d) * smoothstep(42.0, 18.0, d) * (0.35 + 0.65 * aS); gl_Position = projectionMatrix * mv; gl_PointSize = uPx * (0.7 + aS) * 14.0 / max(d, 1.0); }`,fragmentShader:"precision highp float; varying float vA; void main(){ float r = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, r) * vA; gl_FragColor = vec4(vec3(1.0, 0.86, 0.62) * a * 2.6, a); }"}),r=new Ma(n,s);r.frustumCulled=!1;let a=new $i;return a.add(r),{scene:a,mat:s}})(),ra=new ku(Tn,Ll,{x0:-340,x1:340,z0:-430,z1:270}),aa=new zu(Tn);{let i=new Zo(Tn),e=new $i;e.add(Ki.sky.clone()),Bi.environment=i.fromScene(e,0,.1,100).texture,Bi.environmentIntensity=.4,i.dispose()}var Ka=new Bu(Tn,{farSize:+(oa.get("sf")||(Zt?2048:4096)),nearSize:+(oa.get("sn")||(Zt?1024:2048))});uc(.86,"Waiting for the light");vs.group.visible=!1;Ka.collect(Bi);Ki.facades.setAll(1);Ki.trees.setAll(1);Ka.renderFar(Bi,{x0:-215,x1:245,z0:-330,z1:215});vs.group.visible=!0;Ka.renderBoat(Bi,new U(ll.x,0,ll.z));function ef(){let i=Math.min(devicePixelRatio||1,Zt?1.25:1.5)*ja,e=Math.max(2,Math.round(innerWidth*i)),t=Math.max(2,Math.round(innerHeight*i));Tn.setPixelRatio(1),Tn.setSize(e,t,!1),Gt.aspect=e/t,Gt.updateProjectionMatrix(),aa.setSize(e,t),ra.setSize(e,t),fb.mat.uniforms.uPx.value=t/720}ef();addEventListener("resize",ef);var bs={},hc={steer:0,scull:0,brake:!1},Er=+(oa.get("cam")||1),ri={yaw:0,pitch:0,idle:9,zoom:1},Tr=!1,Y0=!0,Dl=i=>{Er=(i+3)%3};addEventListener("keydown",i=>{if(!i.repeat&&(bs[i.code]=!0,!!Tr&&(i.code==="KeyC"&&Dl(Er+1),i.code==="Digit1"&&Dl(0),i.code==="Digit2"&&Dl(1),i.code==="Digit3"&&Dl(2),i.code==="Space"&&(qe.sailUp=qe.sailUp?0:1,i.preventDefault()),i.code==="KeyM"&&(K0=!K0,Oi.setMaster(K0?0:.9)),i.code==="KeyH"))){Y0=!Y0;for(let e of["hud","dots"])_i(e).classList.toggle("off",!Y0)}});addEventListener("keyup",i=>{bs[i.code]=!1});var xs=null;ca.addEventListener("pointerdown",i=>{xs={x:i.clientX,y:i.clientY,id:i.pointerId},ca.setPointerCapture(i.pointerId)});ca.addEventListener("pointermove",i=>{!xs||xs.id!==i.pointerId||(ri.yaw-=(i.clientX-xs.x)*.0045,ri.pitch=Math.max(-.5,Math.min(.9,ri.pitch+(i.clientY-xs.y)*.0035)),xs.x=i.clientX,xs.y=i.clientY,ri.idle=0)});var db=i=>{xs&&xs.id===i.pointerId&&(xs=null)};ca.addEventListener("pointerup",db);ca.addEventListener("pointercancel",db);ca.addEventListener("wheel",i=>{ri.zoom=Math.max(.55,Math.min(1.8,ri.zoom*(1+Math.sign(i.deltaY)*.08))),i.preventDefault()},{passive:!1});var ip=(i,e,t)=>{let n=_i(i);if(n){n.addEventListener("pointerdown",s=>{s.preventDefault(),e()});for(let s of["pointerup","pointercancel","pointerleave"])n.addEventListener(s,t)}},Ar={l:0,r:0,o:0};ip("bL",()=>Ar.l=1,()=>Ar.l=0);ip("bR",()=>Ar.r=1,()=>Ar.r=0);ip("bO",()=>Ar.o=1,()=>Ar.o=0);_i("bC")?.addEventListener("click",()=>Dl(Er+1));var Rr=new Set;try{Rr=new Set(JSON.parse(localStorage.getItem("saltlight.found")||"[]"))}catch{}var GS=_i("dots");Uu.forEach(i=>{let e=document.createElement("i");e.id="dot-"+i.id,Rr.has(i.id)&&(e.className="f"),GS.appendChild(e)});for(let i of nf)Rr.has(i.id)&&(i.on=!0);var Zu=0;function np(i,e){let t=_i("toast");t.querySelector(".n").textContent=i,t.querySelector(".s").textContent=e,t.classList.add("on"),Zu=6.5}function VS(i){Rr.add(i.id);try{localStorage.setItem("saltlight.found",JSON.stringify([...Rr]))}catch{}_i("dot-"+i.id)?.classList.add("f"),np(i.name,i.sub),Oi.event("discover",{pan:0,gain:1});for(let e of nf)e.id===i.id&&(e.on=!0,setTimeout(()=>Oi.event("lantern",{gain:.8}),1400));i.id==="bell"&&setTimeout(()=>Oi.event("bell",{gain:1}),2500),i.id==="roost"&&setTimeout(()=>Oi.event("heron",{pan:-.4,gain:1}),1200),Rr.size===Uu.length&&setTimeout(()=>np("Every lamp is lit","the city remembers you"),9e3)}var sb=new U,rb=new U,ia=new U,J0=new U,GT=new U,VT=new U,$u=ll.heading,Qu=!1,lc=1;function WS(i){if(ri.idle+=i,ri.idle>3.5&&!xs){let r=1-Math.exp(-i*1.2);ri.yaw-=ri.yaw*r,ri.pitch-=ri.pitch*r}let e=qe.heading-$u;e=Math.atan2(Math.sin(e),Math.cos(e)),$u+=e*(1-Math.exp(-i*2.2));let t=vs.group,n=56;if(Er===0){ia.copy(vs.anchors.helm),ia.y+=.12,t.localToWorld(ia);let r=qe.heading+ri.yaw,a=-.04+ri.pitch*.9;J0.set(ia.x+Math.sin(r)*Math.cos(a)*10,ia.y-Math.sin(a)*10+.2,ia.z+Math.cos(r)*Math.cos(a)*10),n=64}else{let r=Er===2,a=(r?17:10.5)*ri.zoom,o=(r?9.5:2.5)+ri.pitch*(r?10:7),c=$u+ri.yaw;J0.set(qe.x+Math.sin(qe.heading)*(r?3.5:1.2),r?2.6:3.1,qe.z+Math.cos(qe.heading)*(r?3.5:1.2));let l=1;for(let h=0;h<14;h++){let u=1-h/14*.86;if(Ll.dist(qe.x-Math.sin(c)*a*u,qe.z-Math.cos(c)*a*u)>.9){l=u;break}l=u}lc+=(l-lc)*(1-Math.exp(-i*(l<lc?9:1.5))),ia.set(qe.x-Math.sin(c)*a*lc,Math.max(.5,o*(.55+.45*lc)),qe.z-Math.cos(c)*a*lc),n=r?52:56}let s=Qu?1-Math.exp(-i*(Er===0?30:6)):1;sb.lerp(ia,s),rb.lerp(J0,!Qu||Er===0?s:1-Math.exp(-i*8)),Qu=!0,Gt.position.copy(sb),Gt.up.set(0,1,0),Gt.lookAt(rb),Er===0&&Gt.rotateZ(-qe.heel*.55),Math.abs(Gt.fov-n)>.05&&(Gt.fov+=(n-Gt.fov)*(1-Math.exp(-i*3)),Gt.updateProjectionMatrix()),Gt.updateMatrixWorld(),Gt.matrixWorldInverse.copy(Gt.matrixWorld).invert()}var Gs=null;window.__view=(i,e,t,n,s,r,a)=>{Gs=[i,e,t,n,s,r,a||56]};window.__boat=(i,e,t,n)=>{qe.x=i,qe.z=e,qe.heading=t,qe.u=0,qe.v=0,qe.r=0,qe.windDir=t-.5,$u=t,Qu=!1,n!==void 0&&(Er=n),Gs=null};var tf=[new ds,new ds],ab=[tf[0]],ob=[tf[1]],Z0=new $e,sa=new U,Pl=new U,cb=0,$0=0,Xa=0,Q0=20,ep=0,tp=6,qS={ms:16,n:0};function pb(i,e){let t=e??Math.min(.1,(i-cb)/1e3||.016);if(cb=i,Xa+=t,fn.slTime.value=Xa,hc.steer=(bs.KeyA||bs.ArrowLeft||Ar.l?1:0)-(bs.KeyD||bs.ArrowRight||Ar.r?1:0),hc.scull=bs.KeyW||bs.ArrowUp||Ar.o?1:0,hc.brake=!!(bs.KeyS||bs.ArrowDown),Tr||hb){$0+=t;let r=0;for(;$0>=1/120&&r++<14;)qe.step(1/120,Tr?hc:{steer:0,scull:0},Xa),$0-=1/120,qe.impact>.25&&Oi.event("bump",{gain:Math.min(1,qe.impact/1.6),pan:0}),qe.tacked&&Oi.event("tack",{gain:.8})}let n=vs.group;if(n.position.set(qe.x,qe.heave,qe.z),n.rotation.set(qe.pitch,qe.heading,-qe.heel),n.updateMatrixWorld(!0),vs.update(t,{t:Xa,boom:qe.boom,fill:qe.fill,luff:qe.luff,rudder:qe.rudder,speed:qe.u,heel:qe.heel}),Gs?(Gt.position.set(Gs[0],Gs[1],Gs[2]),Gt.up.set(0,1,0),Gt.lookAt(Gs[3],Gs[4],Gs[5]),Gt.fov=Gs[6],Gt.updateProjectionMatrix(),Gt.updateMatrixWorld(),Gt.matrixWorldInverse.copy(Gt.matrixWorld).invert()):WS(t),Tr){for(let r of Uu)!Rr.has(r.id)&&Math.hypot(qe.x-r.x,qe.z-r.z)<r.r&&VS(r);if(Zu>0&&(Zu-=t,Zu<=0&&_i("toast").classList.remove("on")),Q0-=t,Q0<0&&(Q0=50+Math.random()*70,Oi.event("cat",{gain:.7,pan:0})),tp-=t,tp<0){tp=9+Math.random()*16;let r=Math.random()*6.28,a=6+Math.random()*14,o=qe.x+Math.cos(r)*a,c=qe.z+Math.sin(r)*a;Ll.dist(o,c)>1.5&&(ra.drop(o,c,.05,.35),Oi.event("fish",{gain:.6,pan:Math.max(-1,Math.min(1,Math.cos(r-qe.heading)))}))}Rr.has("bell")&&(ep-=t,ep<0&&Math.hypot(qe.x-36,qe.z+54)<60&&(ep=45,Oi.event("bell",{gain:.8})))}for(let r of nf){r.lit+=((r.on?1:0)-r.lit)*(1-Math.exp(-t*.8));let a=r.lit*(.9+.1*Math.sin(Xa*9+r.x)*Math.sin(Xa*13.7));r.core.material.color.setRGB(40*a,22*a,7*a),r.glow.material.color.setRGB(1.6*a,1.1*a,.6*a)}Pl.set(qe.x,0,qe.z),Ka.needNear(Pl)&&(n.visible=!1,Ki.facades.setNear(Pl,24),Ki.trees.setAll(1),Ka.renderNear(Bi,Pl),n.visible=!0),Ka.renderBoat(Bi,Pl),Z0.multiplyMatrices(Gt.projectionMatrix,Gt.matrixWorldInverse),tf[0].setFromProjectionMatrix(Z0),ra.step({x:qe.x,z:qe.z,heading:qe.heading,speed:qe.u}),Ki.sky.visible=!0;{let r=new $e().makeScale(1,-1,1);tf[1].setFromProjectionMatrix(Z0.clone().multiply(r))}ra.mat.uniforms.uWindV.value.set(qe.wind[0]/(Math.hypot(qe.wind[0],qe.wind[1])+1e-5),qe.wind[1]/(Math.hypot(qe.wind[0],qe.wind[1])+1e-5),Math.hypot(qe.wind[0],qe.wind[1])),oa.has("norefl")||(Ki.facades.update(Gt.position,ob,0,.1),Ki.trees.update(Gt.position,0,ob),ra.renderReflection(Bi,Gt)),Ki.facades.update(Gt.position,ab),Ki.trees.update(Gt.position,1,ab),Tn.setRenderTarget(aa.main),Tn.clear(),Tn.render(Bi,Gt),aa.copyRefraction(Gt),ra.mat.uniforms.tRefr.value=aa.refr.texture,Tn.autoClear=!1,Tn.setRenderTarget(aa.main),Tn.render(ra.scene,Gt),Tn.render(fb.scene,Gt),Tn.autoClear=!0,sa.copy(Xr).multiplyScalar(1e3).add(Gt.position).project(Gt);let s=sa.z<1?1:0;if(sa.set(sa.x*.5+.5,sa.y*.5+.5,s*Math.max(0,1-Math.max(Math.abs(sa.x),Math.abs(sa.y))*.55)),aa.finish(Gt,t,Xa,sa),Tr){let r=1-Math.min(1,Math.max(0,(Ll.dist(qe.x,qe.z)-3)/22)),a=0;for(let o of Fl.trees){let c=Math.hypot(o.x-qe.x,o.z-qe.z);c<30&&(a=Math.max(a,1-c/30))}if(Oi.update(t,{speed:Math.abs(qe.u),wind:qe.appSpeed,fill:Math.abs(qe.fill),luff:qe.luff,heelRate:qe.heelV,turnRate:qe.r,rudder:qe.rudder/.6,enclosure:r,foliage:a,sculling:hc.scull,wake:Math.min(1,Math.abs(qe.u)/2.4)}),(qS.n++&7)===0){let o=Math.atan2(qe.app[0],qe.app[1])-qe.heading;_i("wnd").setAttribute("transform",`rotate(${(-o*57.3+180).toFixed(0)})`),_i("info").innerHTML=`${(Math.abs(qe.u)*1.944).toFixed(1)} kn<br><span style="opacity:.7">${qe.sailUp?qe.luff>.6?"sail shaking":"sail drawing":"sail lowered"}</span>`}}}window.__frame=async(i=1,e=1/30)=>{for(let t=0;t<20&&Lu>al;t++)await new Promise(n=>setTimeout(n,250));for(let t=0;t<i;t++)t===i-1&&Tn.info.reset(),pb(0,e);return{tris:Tn.info.render.triangles,calls:Tn.info.render.calls,facadeTris:Ki.facades.tris,pos:[qe.x.toFixed(1),qe.z.toFixed(1)],u:qe.u.toFixed(2)}};window.__dbg={renderer:Tn,scene:Bi,camera:Gt,W:Ki,world:Fl,shadows:Ka,U:fn,sim:qe,boat:vs,water:ra,post:aa,audio:Oi,keys:bs,input:hc};uc(1,"Set sail");_i("go").classList.add("ready");var mb=()=>{if(!Tr){Tr=!0,_i("veil").classList.add("gone");for(let i of["hud","dots"])_i(i).classList.remove("off");try{Oi.start(),Oi.setMaster(.9)}catch{}ca.focus(),aa.snap=2,setTimeout(()=>{Rr.size||np("Saltlight","hold a course and the wind comes round to you")},2500)}};_i("go").addEventListener("click",mb);addEventListener("keydown",i=>{!Tr&&(i.code==="Enter"||i.code==="Space")&&mb()});var Il=0,Ju=0,lb=performance.now();function XS(i){let e=i-lb;lb=i,pb(i),Tr&&!oa.has("res")&&(e>26?(Il++,Ju=0):e<15&&(Ju++,Il=Math.max(0,Il-1)),Il>50&&ja>.55?(ja=Math.max(.55,ja-.1),Il=0,ef()):Ju>600&&ja<1&&(ja=Math.min(1,ja+.1),Ju=0,ef()))}hb||Tn.setAnimationLoop(XS);window.__ready=!0;
/*! Bundled license information:

three/build/three.core.js:
three/build/three.module.js:
  (**
   * @license
   * Copyright 2010-2026 Three.js Authors
   * SPDX-License-Identifier: MIT
   *)
*/
