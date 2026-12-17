// Historic shared links identify a case, never a rank. Preserve the hash without redirecting.
const scenario=new URLSearchParams(location.search).get('scenario');
const language=document.querySelector('#language');
if (/^S[0-7]$/.test(scenario)) {
    const link=document.getElementById(scenario);
    link.setAttribute('aria-current','true');
    const url=new URL(language.href);
    url.searchParams.set('scenario',scenario);
    language.href=url.href;
}
function sync(){
    language.hash=/^#(?:page-\d{3}|S[0-7]|main|results|report|proof|dates|methode|gabarits|comprendre)$/.test(location.hash)?location.hash:'';
}
sync();
window.addEventListener('hashchange',sync);
