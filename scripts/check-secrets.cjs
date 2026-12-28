/* Check tracked and unignored files, never print credential values. */
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const root = execFileSync('git', ['rev-parse', '--show-toplevel'], {encoding:'utf8'}).trim();
const files = execFileSync('git', ['ls-files','--cached','--others','--exclude-standard','-z'], {cwd:root,encoding:'utf8',maxBuffer:16*1024*1024}).split('\0').filter(Boolean);
const patterns = [
 ['Google API key', /AIza[0-9A-Za-z_-]{35}/],
 ['GitHub token', /gh[pousr]_[A-Za-z0-9_]{30,}/],
 ['AWS access key', /AKIA[0-9A-Z]{16}/],
 ['private key', /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/],
 ['JWT literal', /eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{12,}\.[A-Za-z0-9_-]{20,}/],
];
let errors=0;
for (const name of new Set(files)) {
 if (/(?:^|\/)(?:\.env(?:\.(?!example$)[^/]+)?|[^/]+\.(?:jks|p12|p8|key|pem|backup))$/i.test(name)) {
  console.error('Prohibited sensitive file: '+name); errors++; continue;
 }
 if (!/\.(?:[cm]?[jt]sx?|json|yaml|yml|md|txt|sql|ps1|sh|html|env|example|xml|properties)$/i.test(name)) continue;
 const file=path.join(root,name);
 if (!fs.existsSync(file)||!fs.statSync(file).isFile()) continue;
 const data=fs.readFileSync(file,'utf8');
 for(const [kind,pattern] of patterns) if(pattern.test(data)) {console.error(kind+' pattern in '+name);errors++;}
}
if(errors)process.exitCode=1;
else console.log('Secret pattern gate passed; no matching current files. Not a comprehensive secret scanner.');
