/* Cover papers: small repeated patterns, like the wrappers of old school notebooks. */
export const COLOURS={garnet:'#9C4436',blue:'#34586F',sage:'#5F7360',ochre:'#A67C3D',slate:'#5B6470',ink:'#3A3733',plum:'#6E4A55',sienna:'#8A5A3C'};
const P='#F3ECDC';
/* each pattern: [width, height, drawing] */
const M={
  diamonds:[34,48,`<path d="M17 0 34 24 17 48 0 24Z"/><path d="M17 11 26 24 17 37 8 24Z"/><path d="M17 20v8M13.5 24h7"/>`],
  suns:[64,64,(()=>{let s='<circle cx="16" cy="16" r="5"/>';for(let i=0;i<12;i++){const a=i*Math.PI/6,r=i%2?10:12.5;s+=`<path d="M${(16+7*Math.cos(a)).toFixed(1)} ${(16+7*Math.sin(a)).toFixed(1)}L${(16+r*Math.cos(a)).toFixed(1)} ${(16+r*Math.sin(a)).toFixed(1)}"/>`;}
    const rose=(x,y)=>{let r=`<circle cx="${x}" cy="${y}" r="2"/>`;for(let i=0;i<5;i++){const a=-Math.PI/2+i*Math.PI*2/5;r+=`<circle cx="${(x+4.6*Math.cos(a)).toFixed(1)}" cy="${(y+4.6*Math.sin(a)).toFixed(1)}" r="2.9"/>`;}return r;};
    const so=s;return so+`<g transform="translate(32 32)">${so}</g>`+rose(48,16)+rose(16,48);})()],
  hills:[60,44,`<path d="M0 20 15 3 30 20M30 42 45 25 60 42"/><path d="M15 3 19 20M15 3 23 20M15 3 26.5 20M45 25 49 42M45 25 53 42M45 25 56.5 42"/>`],
  buttons:[44,44,(()=>{const b=(x,y)=>`<circle cx="${x}" cy="${y}" r="9.5"/><circle cx="${x}" cy="${y}" r="7"/><circle cx="${x-2.2}" cy="${y-2.2}" r="1.1"/><circle cx="${x+2.2}" cy="${y-2.2}" r="1.1"/><circle cx="${x-2.2}" cy="${y+2.2}" r="1.1"/><circle cx="${x+2.2}" cy="${y+2.2}" r="1.1"/>`;return b(11,11)+b(33,33);})()],
  veins:[56,40,(()=>{let s='';for(let k=0;k<2;k++)for(let i=0;i<8;i++){const x=k*28+i*3.5;s+=k?`<path d="M${x} 0v18M${x-28} 20v18"/>`:'';}return s+`<path d="M0 0h56M0 20h56"/><path d="M4 5h20M2 9h22M6 13h16M32 25h20M30 29h22M34 33h16"/>`;})()],
  pomegranates:[48,56,(()=>{const g=(x,y)=>`<circle cx="${x}" cy="${y}" r="6"/><path d="M${x-3} ${y-6.5}h6M${x} ${y-7}c-6-4-4-9-3-12 1 3 2 3 3 1 1-3 0-5 1-7 2 3 6 9-1 18"/>`;return g(12,22)+g(36,50);})()],
  scales:[40,20,`<path d="M0 0a20 20 0 0 0 40 0M6 0a14 14 0 0 0 28 0M12 0a8 8 0 0 0 16 0M-20 10a20 20 0 0 0 40 0M-14 10a14 14 0 0 0 28 0M-8 10a8 8 0 0 0 16 0M20 10a20 20 0 0 0 40 0M26 10a14 14 0 0 0 28 0M32 10a8 8 0 0 0 16 0"/>`],
  timbers:[52,52,`<path d="M0 0h52M0 4h52M0 0v52M4 4v48M26 4v48M30 4v48M4 28h48M4 32h48"/><path d="M4 28 26 4M30 32 52 52M52 4 30 28"/><path d="M4 52 26 32"/>`],
  cornflowers:[52,60,(()=>{const f=(x,y)=>{let s='';for(let i=0;i<7;i++){const a=-Math.PI+i*Math.PI/6;const X=x+11*Math.cos(a),Y=y+11*Math.sin(a);s+=`<path d="M${x} ${y}L${X.toFixed(1)} ${Y.toFixed(1)}M${(x+8*Math.cos(a-.12)).toFixed(1)} ${(y+8*Math.sin(a-.12)).toFixed(1)}L${(x+12*Math.cos(a-.16)).toFixed(1)} ${(y+12*Math.sin(a-.16)).toFixed(1)}M${(x+8*Math.cos(a+.12)).toFixed(1)} ${(y+8*Math.sin(a+.12)).toFixed(1)}L${(x+12*Math.cos(a+.16)).toFixed(1)} ${(y+12*Math.sin(a+.16)).toFixed(1)}"/>`;}return s+`<path d="M${x-3} ${y}q3 6 6 0zM${x} ${y+3}q-1 6 2 11M${x} ${y+10}q-5-1-7-5"/>`;};return f(13,14)+f(39,44);})()],
  stars:[44,44,(()=>{const e=(x,y,r)=>{let s='M';for(let i=0;i<16;i++){const a=i*Math.PI/8-Math.PI/2,q=i%2?r*.42:i%4?r*.7:r;s+=`${i?'L':''}${(x+q*Math.cos(a)).toFixed(1)} ${(y+q*Math.sin(a)).toFixed(1)}`;}return`<path d="${s}Z"/>`;};return e(11,11,10)+e(33,33,10)+'<circle cx="33" cy="11" r="1.2"/><circle cx="11" cy="33" r="1.2"/>';})()],
  wheat:[40,56,(()=>{const f=(x,y)=>{let s=`<path d="M${x} ${y}v26"/>`;for(let i=0;i<5;i++)s+=`<path d="M${x} ${y+i*4+3}q-6-1-6-6 6 0 6 6 0-6 6-6 0 5-6 6"/>`;return s+`<path d="M${x} ${y-5}v5"/>`;};return f(10,5)+f(30,33);})()],
  weave:[32,32,`<path d="M2 0v14M6 0v14M10 0v14M14 0v14M16 2h16M16 6h16M16 10h16M16 14h16M0 18h16M0 22h16M0 26h16M0 30h16M18 16v16M22 16v16M26 16v16M30 16v16"/>`],
  leaves:[36,52,(()=>{const f=(x,y,s)=>`<path d="M${x} ${y}q${8*s} 6 0 22q${-8*s}-8 0-22v22"/>`;return f(9,2,1)+f(27,28,1)+'<path d="M9 24q9 3 18 4M27 50q9 2 18 4M-9 50Q0 52 9 54"/>';})()],
  bricks:[48,32,`<path d="M0 0h48M0 16h48M0 0v16M24 16v16"/><path d="M4 4h40M4 8h36M4 12h40M28 20h20M28 24h16M28 28h20M0 20h20M0 24h16M0 28h20"/>`],
  rings:[60,60,(()=>{let s='';for(let r=4;r<30;r+=4.3)s+=`<ellipse cx="30" cy="30" rx="${r}" ry="${r*.93}"/>`;return s+'<path d="M30 30 44 8"/>';})()],
  dashes:[30,22,`<path d="M3 5h9M18 5h9M-4 16h7M10 16h9M26 16h9"/>`],
  rails:[40,40,`<path d="M10 0v40M16 0v40M4 5h18M4 13h18M4 21h18M4 29h18M4 37h18M30 0v40M36 0v40" /><path d="M24 9h16M24 17h16M24 25h16M24 33h16M24 1h16"/>`],
  tiles:[56,56,(()=>{const e=(x,y,r)=>{let a='M',b='M';for(let i=0;i<16;i++){const g=i*Math.PI/8-Math.PI/2,q=i%2?r*.765:r;a+=`${i?'L':''}${(x+q*Math.cos(g)).toFixed(1)} ${(y+q*Math.sin(g)).toFixed(1)}`;b+=`${i?'L':''}${(x+q*.55*Math.cos(g)).toFixed(1)} ${(y+q*.55*Math.sin(g)).toFixed(1)}`;}return`<path d="${a}Z"/><path d="${b}Z"/>`;};
    return e(28,28,17)+e(0,0,17)+e(56,0,17)+e(0,56,17)+e(56,56,17)+'<path d="M28 0 33 5.5 28 11 23 5.5ZM28 45 33 50.5 28 56 23 50.5ZM0 28 5.5 23 11 28 5.5 33ZM45 28 50.5 23 56 28 50.5 33Z"/>';})()],
  ovals:[46,58,`<ellipse cx="23" cy="29" rx="15" ry="20"/><ellipse cx="23" cy="29" rx="12" ry="16.5"/><path d="M0 0q6 0 6 6M46 0q-6 0-6 6M0 58q6 0 6-6M46 58q-6 0-6-6"/>`]
};
export const PATTERNS=Object.keys(M);
export function paper(pattern,colour){
  const [w,h,d]=M[pattern]||M.leaves;
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="${COLOURS[colour]||colour}"/><g fill="none" stroke="${P}" stroke-opacity=".74" stroke-width="1" stroke-linecap="round" stroke-linejoin="round">${d}</g></svg>`;
  return`url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}
export const BY_TRADE={land:'wheat',textile:'weave',mine:'veins',wood:'rings',iron:'diamonds',earth:'bricks',food:'wheat',leather:'dashes',craft:'buttons',water:'scales',commerce:'dashes',arms:'pomegranates',office:'diamonds',church:'stars',nobles:'diamonds',roads:'rails',learning:'stars',house:'leaves',workshop:'weave'};
const C=Object.keys(COLOURS),hash=t=>{let h=7;for(const c of String(t))h=(h*31+c.charCodeAt(0))>>>0;return h;};
/* always the same cover for the same person or place */
export const paperOf=p=>[BY_TRADE[p.trades?.find(x=>x!=='land'&&x!=='house')||p.trades?.[0]]||'leaves',C[hash(p.id)%C.length]];
export const paperOfPlace=(l,wet)=>[wet?'scales':['timbers','bricks','hills','rings','cornflowers','leaves'][hash(l.town)%6],C[hash(l.name)%C.length]];
