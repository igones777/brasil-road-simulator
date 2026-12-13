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
