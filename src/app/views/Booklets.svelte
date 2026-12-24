<script>
  import { S, openBooklet } from '../state.svelte.js';
  import { atlas } from '../model.svelte.js';
  import { shelf, random } from '../book/compose.js';
  import { paper } from '../book/papers.js';
  import { t } from '../../i18n/index.svelte.js';
  const A = atlas(), books = $derived(shelf(A, S.side));
</script>
<div class="table scroll">
  <ul>{#each books as b (b.id)}<li><button onclick={() => openBooklet(b.id)} style:background-image={paper(...b.paper)}><span class="lab">{b.title}</span><i></i></button></li>{/each}</ul>
  <p>{t('Every ancestor and every place has a booklet too, at the foot of its card.')} <button class="link" onclick={() => { const r = random(A, S.side); if (r) openBooklet(r); }}>{t('Open one at random')}</button></p>
</div>
<style>
  .table{position:fixed;inset:78px 0 0;padding:clamp(14px,4vh,48px) clamp(24px,7vw,120px) 60px}
  ul{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(clamp(170px,15vw,230px),1fr));gap:clamp(30px,5vh,56px) clamp(24px,4vw,64px)}
  li button{position:relative;display:block;width:100%;aspect-ratio:3/4.25;transition:transform .45s cubic-bezier(.2,.7,.2,1);transform-origin:50% 100%}
  li button::before{content:'';position:absolute;inset:auto 1% -9px;height:18px;background:radial-gradient(closest-side,rgba(60,44,22,.3),transparent);z-index:-1}
  li button::after{content:'';position:absolute;left:100%;top:2px;bottom:2px;width:5px;background:repeating-linear-gradient(90deg,#CDBFA3 0 1px,#F2EAD8 1px 2.3px)}
  li button:hover{transform:translateY(-7px) rotate(-.5deg)}
  i{position:absolute;inset:0;background:linear-gradient(90deg,rgba(20,12,4,.34),rgba(20,12,4,.05) 2.6%,rgba(255,255,255,.12) 3.7%,rgba(20,12,4,.12) 5%,transparent 8%)}
  .lab{position:absolute;left:17%;right:12%;top:16%;min-height:30%;display:grid;place-items:center;text-align:center;background:#FBF7ED;outline:1px solid #3a332a;outline-offset:-6px;padding:18px 12px;font-size:clamp(18px,1.4vw,22px);line-height:1.18;text-wrap:balance;overflow-wrap:anywhere}
  p{margin-top:clamp(36px,6vh,64px);max-width:60ch}
  @media(max-width:760px){.table{inset:104px 0 0;padding:16px 18px 50px}ul{grid-template-columns:1fr 1fr;gap:30px 24px}.lab{font-size:clamp(15.5px,4.25vw,18px);left:10%;right:6%;padding:14px 8px}}
</style>
