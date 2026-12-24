import { readFile } from 'node:fs/promises'
import path from 'node:path'

/**
 * Las texturas del catálogo (madera, revoque, pisos) vienen comprimidas y las abre un programa que trae `three`. Ese
 * programa arma funciones a partir de texto, y nuestra política de seguridad no lo permite (docs/adr/0006): sin esto los
 * materiales quedan blancos. Servimos el mismo archivo con esas dos líneas escritas como funciones comunes.
 */
const FOLDER = path.join(process.cwd(), 'node_modules/three/examples/jsm/libs/basis')

const TYPES = {
  'basis_transcoder.js': 'text/javascript; charset=utf-8',
  'basis_transcoder.wasm': 'application/wasm',
} as const

export const TRANSCODER_FILES = Object.keys(TYPES) as (keyof typeof TYPES)[]

const INVOKER = 'var invokerFn=newFunc(Function,args)(...closureArgs);'
const PLAIN_INVOKER = `var wiredTypes=argTypes.slice();var invokerFn=function(...given){
if(given.length!==argCount-2)throwBindingError("function "+humanName+" called with "+given.length+" arguments, expected "+(argCount-2));
var destructors=needsDestructorStack?[]:null;var wired=[];
if(isClassMethodFunc)wired.push(wiredTypes[1]["toWireType"](destructors,this));
given.forEach((value,i)=>wired.push(wiredTypes[i+2]["toWireType"](destructors,value)));
var rv=cppInvokerFunc(cppTargetFunc,...wired);
if(needsDestructorStack)runDestructors(destructors);
else for(var i=isClassMethodFunc?1:2;i<wiredTypes.length;++i){var release=wiredTypes[i].destructorFunction;if(release!==null)release(wired[isClassMethodFunc?i-1:i-2])}
if(returns)return wiredTypes[0]["fromWireType"](rv)};`

const CALLER = 'var invokerFunction=newFunc(Function,params)(...args);'
const PLAIN_CALLER = `var invokerFunction=function(obj,func,destructorsRef,pointer){
var at=0;var values=types.map(type=>{var value=type["readValueFromPointer"](pointer+at);at+=type["argPackAdvance"];return value});
var rv=kind===1?new func(...values):kind===0?func.call(obj,...values):func.call(...values);
if(!retType.isVoid)return emval_returnValue(retType,destructorsRef,rv)};`

function swap(source: string, from: string, to: string): string {
  const parts = source.split(from)
  if (parts.length !== 2) throw new Error('basis_transcoder.js cambió: revisar lib/basis-transcoder.ts')
  return parts.join(to)
}

/** El descompresor, sin armar funciones a partir de texto. */
export const withoutEval = (source: string): string =>
  swap(swap(source, INVOKER, PLAIN_INVOKER), CALLER, PLAIN_CALLER)

export async function transcoderFile(name: string): Promise<{ body: BodyInit; type: string } | null> {
  const file = TRANSCODER_FILES.find((known) => known === name)
  if (!file) return null
  const content = await readFile(path.join(FOLDER, file))
  const body = file.endsWith('.js') ? withoutEval(content.toString('utf8')) : new Uint8Array(content)
  return { body, type: TYPES[file] }
}
