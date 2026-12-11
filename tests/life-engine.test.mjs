import test from 'node:test';
import assert from 'node:assert/strict';
import {nextGeneration,patternWorld} from '../assets/life-engine.mjs';
const count=world=>world.reduce((a,b)=>a+b,0);
test('empty world and isolated cell disappear',()=>{
 const cells=new Uint8Array(25);assert.equal(count(nextGeneration(cells,5,5)),0);cells[12]=1;assert.equal(count(nextGeneration(cells,5,5)),0);assert.equal(cells[12],1);
});
test('a block is stable and all updates are simultaneous',()=>{
 const cells=new Uint8Array(36);[14,15,20,21].forEach(i=>cells[i]=1);assert.deepEqual(nextGeneration(cells,6,6),cells);
});
test('blinker returns after two generations',()=>{
 const cells=patternWorld('blinker',20,20),one=nextGeneration(cells,20,20);assert.notDeepEqual(one,cells);assert.equal(count(one),3);assert.deepEqual(nextGeneration(one,20,20),cells);
});
test('pulsar has 48 cells and a period of three',()=>{
 const initial=patternWorld('pulsar',40,28);assert.equal(count(initial),48);let cells=initial;for(let i=0;i<3;i++)cells=nextGeneration(cells,40,28);assert.deepEqual(cells,initial);
});
test('glider moves one cell diagonally after four generations',()=>{
 const initial=patternWorld('glider',20,20);let cells=initial;for(let i=0;i<4;i++)cells=nextGeneration(cells,20,20);
 const shifted=new Uint8Array(400);for(let y=0;y<20;y++)for(let x=0;x<20;x++)shifted[((y+1)%20)*20+(x+1)%20]=initial[y*20+x];assert.deepEqual(cells,shifted);
});
test('opposite edges are neighbours',()=>{
 const cells=new Uint8Array(25);[4,0,1].forEach(i=>cells[i]=1);const next=nextGeneration(cells,5,5);assert.equal(next[20],1);assert.equal(next[5],1);assert.equal(count(next),3);
});
test('invalid board dimensions and unknown presets fail clearly',()=>{
 assert.throws(()=>nextGeneration(new Uint8Array(9),2,3));assert.throws(()=>nextGeneration(new Uint8Array(9),5,5));assert.throws(()=>patternWorld('unknown',20,20));assert.throws(()=>patternWorld('pulsar',5,5));
});
