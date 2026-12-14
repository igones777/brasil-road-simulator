// Rode com node tools/versionar.js antes de publicar. A URL só muda quando o arquivo muda.
const fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto");
const raiz=path.resolve(__dirname,".."), pagina=path.join(raiz,"index.html");
const original=fs.readFileSync(pagina,"utf8");
const html=original.replace(/(src|href)="((?:js|libs)\/[\w.-]+\.js|estilo\.css)(?:\?v=[\w.-]+)?"/g,(_,attr,nome)=>{
  const hash=crypto.createHash("sha256").update(fs.readFileSync(path.join(raiz,nome))).digest("hex").slice(0,12);
  return attr+'="'+nome+'?v='+hash+'"';
});
if(html!==original){
  if(process.argv.includes("--check"))throw Error("Execute node tools/versionar.js para atualizar o index.html");
  fs.writeFileSync(pagina,html);
}
// Entrada autônoma no mesmo domínio para recuperar falhas de rede sem perder o save.
const ler=nome=>fs.readFileSync(path.join(raiz,nome),"utf8");
const scripts=Array.from(html.matchAll(/<link rel="preload" as="script" href="([^?]+)\?[^"]+">/g),m=>ler(m[1]));
if(!scripts.length || scripts.some(s=>/<\/script/i.test(s)))throw Error("Verifique os scripts da entrada autônoma");
const completo=html.replace(/<link rel="stylesheet"[^>]*>/,()=>"<style>"+ler("estilo.css")+"</style>")
  .replace(/<link rel="preload" as="script" [^>]+>/g,"")
  .replace(/\/\/ INICIO DO CARREGADOR[\s\S]*?<\/script>/,()=>"</script>\n"+scripts.map(s=>"<script>\n"+s+"\n</script>").join("\n"));
if(process.argv.includes("--check")){
  if(ler("jogar.html")!==completo)throw Error("Atualize jogar.html com node tools/versionar.js");
}else fs.writeFileSync(path.join(raiz,"jogar.html"),completo);
