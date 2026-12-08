export const MODES = Object.freeze({
  beginner: { label: 'Новичок', cols: 9, rows: 9, mines: 10 },
  intermediate: { label: 'Любитель', cols: 16, rows: 16, mines: 40 },
  expert: { label: 'Профессионал', cols: 30, rows: 16, mines: 99 }
});

export class Minesweeper {
  constructor(mode = 'beginner', random = Math.random, now = Date.now) {
    this.mode = MODES[mode] ? mode : 'beginner';
    Object.assign(this, MODES[this.mode]);
    this.random = random;
    this.now = now;
    this.cells = Array.from({ length: this.cols * this.rows }, () => ({ mine: false, value: 0, open: false, flag: false }));
    this.status = 'ready';
    this.startedAt = null;
    this.endedAt = null;
    this.exploded = -1;
  }
  neighbors(index) {
    const x = index % this.cols, y = Math.floor(index / this.cols), result = [];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if ((!dx && !dy) || x + dx < 0 || x + dx >= this.cols || y + dy < 0 || y + dy >= this.rows) continue;
      result.push((y + dy) * this.cols + x + dx);
    }
    return result;
  }
  get flags() { return this.cells.reduce((n, c) => n + Number(c.flag), 0); }
  get elapsed() { return this.startedAt === null ? 0 : Math.floor(((this.endedAt ?? this.now()) - this.startedAt) / 1000); }
  plant(first) {
    const safe = new Set([first, ...this.neighbors(first)]);
    const positions = this.cells.map((_, i) => i).filter(i => !safe.has(i));
    for (let i = positions.length - 1; i > 0; i--) {
      const j = Math.floor(this.random() * (i + 1));
      [positions[i], positions[j]] = [positions[j], positions[i]];
    }
    positions.slice(0, this.mines).forEach(i => this.cells[i].mine = true);
    this.cells.forEach((cell, i) => cell.value = this.neighbors(i).filter(n => this.cells[n].mine).length);
    this.status = 'playing';
    this.startedAt = this.now();
  }
  reveal(index) {
    const cell = this.cells[index];
    if (!cell || ['won', 'lost'].includes(this.status) || cell.flag || cell.open) return false;
    if (this.status === 'ready') this.plant(index);
    if (cell.mine) {
      this.exploded = index;
      this.finish('lost');
      return true;
    }
    const pending = [index];
    while (pending.length) {
      const next = pending.pop(), c = this.cells[next];
      if (c.open || c.flag || c.mine) continue;
      c.open = true;
      if (!c.value) pending.push(...this.neighbors(next).filter(i => !this.cells[i].open));
    }
    if (this.cells.every(c => c.mine || c.open)) this.finish('won');
    return true;
  }
  flag(index) {
    const c = this.cells[index];
    if (!c || c.open || ['won', 'lost'].includes(this.status)) return false;
    if (!c.flag && this.flags >= this.mines) return false;
    c.flag = !c.flag;
    return true;
  }
  chord(index) {
    const c = this.cells[index];
    if (this.status !== 'playing' || !c?.open || !c.value) return false;
    const nearby = this.neighbors(index);
    if (nearby.filter(i => this.cells[i].flag).length !== c.value) return false;
    for (const i of nearby) {
      this.reveal(i);
      if (this.status !== 'playing') break;
    }
    return true;
  }
  finish(status) {
    this.status = status;
    this.endedAt = this.now();
    if (status === 'won') this.cells.forEach(c => { if (c.mine) c.flag = true; });
  }
}
