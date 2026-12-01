const vm=require('vm'),fs=require('fs');const R='/home/claude/redlinetrivia/';const ctx={console,TextEncoder,TextDecoder};ctx.globalThis=ctx;ctx.DBG=1;vm.createContext(ctx);vm.runInContext(fs.readFileSync(R+'js/data.js','utf8'),ctx);vm.runInContext(fs.readFileSync('/tmp/eng_dbg.js','utf8'),ctx);
ctx.RL.dailyTemplates(60);
