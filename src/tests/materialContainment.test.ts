import {afterEach,describe,expect,it,vi} from 'vitest';
import {mkdirSync,writeFileSync,realpathSync,lstatSync,symlinkSync,renameSync} from 'node:fs';
import {join,sep} from 'node:path';
import {createProjectScratch,removeProjectScratch} from '../../scripts/project-workspace.mjs';
import {containedFile} from '../../scripts/verify-frozen-artifact.mjs';

vi.mock('node:fs',async original=>{const actual=await original<typeof import('node:fs')>();return {...actual,realpathSync:vi.fn(actual.realpathSync),lstatSync:vi.fn(actual.lstatSync)};});
const owned:string[]=[];
afterEach(()=>{vi.mocked(realpathSync).mockRestore();vi.mocked(lstatSync).mockClear();for(const p of owned.splice(0))removeProjectScratch(p);});
function fixture(){const root=createProjectScratch('containment');owned.push(root);const parts=['one','two','three','four'],directory=join(root,...parts);mkdirSync(directory,{recursive:true});const file=join(directory,'data.json');writeFileSync(file,'original');return {root,directory,file,parts};}

describe('Material containment: all ancestors checked without repeated canonical walks',()=>{
 it('checks every ancestor and canonical endpoints without a realpath walk per ancestor',()=>{
  const f=fixture();vi.mocked(realpathSync).mockClear();vi.mocked(lstatSync).mockClear();
  expect(containedFile(f.root,f.file)).toBe(f.file);
  expect(vi.mocked(realpathSync).mock.calls.map(call=>call[0])).toEqual([f.root,f.file]);
  const expected=[f.root,...f.parts.map((_,i)=>join(f.root,...f.parts.slice(0,i+1))),f.file];
  expect(vi.mocked(lstatSync).mock.calls.map(call=>call[0])).toEqual([...expected,f.file]);
 });
 it('accepts a regular directory only with explicit directory mode',()=>{const f=fixture();expect(containedFile(f.root,f.directory,true)).toBe(f.directory);expect(()=>containedFile(f.root,f.directory)).toThrow('type mismatch');expect(()=>containedFile(f.root,f.file,true)).toThrow('type mismatch');});
 it.each(['..','../outside','./'])('rejects root or escaping material: %s',relative=>{const f=fixture();expect(()=>containedFile(f.root,relative)).toThrow('boundary');});
 it('rejects missing ancestors without creating them',()=>{const f=fixture();expect(()=>containedFile(f.root,join(f.root,'missing','data'))).toThrow();});
 it('rejects a junction at an intermediate ancestor',()=>{const f=fixture(),target=fixture();symlinkSync(target.directory,join(f.root,'jump'),process.platform==='win32'?'junction':'dir');expect(()=>containedFile(f.root,join(f.root,'jump','data.json'))).toThrow('reparse');});
 it('rejects a linked root and a final linked directory',()=>{const f=fixture(),target=fixture(),link=join(f.root,'jump');symlinkSync(target.directory,link,process.platform==='win32'?'junction':'dir');expect(()=>containedFile(link,join(link,'data.json'))).toThrow('root');expect(()=>containedFile(f.root,link,true)).toThrow('reparse');});
 it('does not cache an ancestor across calls when it is replaced by a junction',()=>{const f=fixture(),target=fixture();expect(containedFile(f.root,f.file)).toBe(f.file);renameSync(join(f.root,'one'),join(f.root,'preserved'));symlinkSync(target.directory,join(f.root,'one'),process.platform==='win32'?'junction':'dir');expect(()=>containedFile(f.root,join(f.root,'one','data.json'))).toThrow('reparse');});
 it('rejects noncanonical endpoint resolution even when lstat reports regular ancestors',()=>{const f=fixture();vi.mocked(realpathSync).mockImplementationOnce(()=>f.root).mockImplementationOnce(()=>f.file+sep+'alias');expect(()=>containedFile(f.root,f.file)).toThrow('reparse');});
 it('rechecks endpoint type after canonical resolution if a file is replaced by a directory',async()=>{
  const f=fixture(),actual=await vi.importActual<typeof import('node:fs')>('node:fs');let replaced=false;
  vi.mocked(realpathSync).mockImplementation(p=>{if(p===f.file&&!replaced){renameSync(f.file,f.file+'.preserved');mkdirSync(f.file);replaced=true;}return actual.realpathSync(p);});
  expect(()=>containedFile(f.root,f.file)).toThrow('type mismatch');
 });
});
