// CommonJS Jest harness for ESM-only Nest dependencies; production uses Node's native require(esm).
const ts=require('typescript');
module.exports={
 process(source,filename){
  const prepared=source.replace(/const require\s*=\s*createRequire\(import\.meta\.url\);/g,'').replace(/import\.meta\.url/g,"require('node:url').pathToFileURL(__filename).href");
  const {outputText}=ts.transpileModule(prepared,{fileName:filename,compilerOptions:{allowJs:true,target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,esModuleInterop:true}});
  return {code:outputText};
 }
};
