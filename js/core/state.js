/* ---------- state ---------- */
const COLS=['items','footin','jobs','editor','footage','inspo','products','boards','readymeta','pubmeta','published','invoices','workprojects','captions','broll','gaya','vo','edpwa','brlib','threads','redo','tipsrep','carousel','photos','insight','iggrid','design','trials','trialmeta','vosplit','phdraft','sb','gsets','trauto','ftap','ftsel','pertama','ytplan','ytlong','pov','aied','aisel','aibank','aibanksel','stories','oneshoot','tests','kit','kitsel','enhance','tpbank','gcard','library','newvid','nvst','footset','footlib'];
const S={settings:null,sync:{folders:null,topost:null,toedit:null,toeditmarks:null,storage:null},styles:null};COLS.forEach(c=>S[c]=[]);
const ui={view:'home',q:{},draft:{type:'text',title:'',text:''}};
let DB=null,ASSETS=null,SAMPLE=null,DICT=null,MCP=null,mode='loading',renderPending=false;

