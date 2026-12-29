import {mkdirSync,writeFileSync} from 'node:fs'
import {preset,scenarios} from './src/festival/world'
mkdirSync('examples',{recursive:true})
for(const k of Object.keys(scenarios) as (keyof typeof scenarios)[])writeFileSync('examples/'+k.toLowerCase().replaceAll(' ','-')+'.json',JSON.stringify(preset(k),null,2))
