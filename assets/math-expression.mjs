// A deliberately small expression grammar, without eval or generated code
const functions = {sin:Math.sin,cos:Math.cos,tan:Math.tan,abs:Math.abs,sqrt:Math.sqrt,log:Math.log,exp:Math.exp};
export function compileExpression(source) {
  if(typeof source!=='string'||!source.trim())throw Error('Напиши формулу, например sin(x + t)');
  if(source.length>160)throw Error('Формула слишком длинная');
  const tokens=[];let offset=0;
  while(offset<source.length){
    if(/\s/.test(source[offset])){offset++;continue}
    const rest=source.slice(offset), match=/^(?:(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|[a-zA-Z]+|[+*/^()\-])/.exec(rest);
    if(!match)throw Error('Не понимаю символ '+source[offset]);
    tokens.push(match[0].toLowerCase());offset+=match[0].length;
  }
  let position=0,depth=0;
  const take=()=>tokens[position++],peek=()=>tokens[position];
  function primary(){
    if(++depth>32)throw Error('Слишком много вложенных скобок');
    const token=take();let fn;
    if(token==='('){fn=add();if(take()!==')')throw Error('Не хватает закрывающей скобки')}
    else if(token==='x')fn=x=>x;
    else if(token==='t')fn=(x,t)=>t;
    else if(token==='pi')fn=()=>Math.PI;
    else if(token==='e')fn=()=>Math.E;
    else if(token&&Object.hasOwn(functions,token)){
      if(take()!=='(')throw Error('После '+token+' нужны скобки');
      const arg=add();if(take()!==')')throw Error('Не хватает закрывающей скобки');
      fn=(x,t)=>functions[token](arg(x,t));
    }else if(token&&/^\d|^\.\d/.test(token)){const value=Number(token);if(!Number.isFinite(value))throw Error('Слишком большое число');fn=()=>value}
    else throw Error(token?'Не понимаю '+token:'Формула не закончена');
    depth--;return fn;
  }
  function power(){const left=primary();if(peek()==='^'){take();const right=unary();return(x,t)=>left(x,t)**right(x,t)}return left}
  function unary(){if(peek()==='-'){take();const arg=unary();return(x,t)=>-arg(x,t)}if(peek()==='+'){take();return unary()}return power()}
  function multiply(){let left=unary();while(peek()==='*'||peek()==='/'){const op=take(),a=left,b=unary();left=op==='*'?(x,t)=>a(x,t)*b(x,t):(x,t)=>a(x,t)/b(x,t)}return left}
  function add(){let left=multiply();while(peek()==='+'||peek()==='-'){const op=take(),a=left,b=multiply();left=op==='+'?(x,t)=>a(x,t)+b(x,t):(x,t)=>a(x,t)-b(x,t)}return left}
  const evaluate=add();if(position!==tokens.length)throw Error('Проверь скобки и знаки, умножение пишется как 2*x');
  return evaluate;
}
