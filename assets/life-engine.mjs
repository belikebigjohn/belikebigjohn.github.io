// Conway's B3/S23 rule on a wrapping rectangular grid
export const PATTERNS = Object.freeze({
 glider:['.O.','..O','OOO'],
 blinker:['OOO'],
 pulsar:['..OOO...OOO..','.............','O....O.O....O','O....O.O....O','O....O.O....O','..OOO...OOO..','.............','..OOO...OOO..','O....O.O....O','O....O.O....O','O....O.O....O','.............','..OOO...OOO..'],
 colony:['.OO','OO.','.O.']
});
function dimensions(cols,rows){if(!Number.isInteger(cols)||!Number.isInteger(rows)||cols<3||rows<3||cols>128||rows>128)throw Error('Invalid world dimensions')}
export function nextGeneration(cells,cols,rows){
 dimensions(cols,rows);if(cells.length!==cols*rows)throw Error('World size mismatch');
 const next=new Uint8Array(cells.length);
 for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
  let neighbours=0;
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(dx||dy)neighbours+=cells[((y+dy+rows)%rows)*cols+(x+dx+cols)%cols]?1:0;
  const i=y*cols+x;next[i]=neighbours===3||(cells[i]&&neighbours===2)?1:0;
 }
 return next;
}
export function patternWorld(name,cols,rows){
 dimensions(cols,rows);const pattern=PATTERNS[name];if(!pattern)throw Error('Unknown pattern');
 if(pattern.length>rows||pattern[0].length>cols)throw Error('Pattern does not fit');
 const cells=new Uint8Array(cols*rows),ox=Math.floor((cols-pattern[0].length)/2),oy=Math.floor((rows-pattern.length)/2);
 pattern.forEach((line,y)=>[...line].forEach((value,x)=>{if(value==='O')cells[(oy+y)*cols+ox+x]=1}));return cells;
}
