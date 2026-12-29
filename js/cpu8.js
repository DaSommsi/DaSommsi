/**
 * CPU8 emulator. Runs the machine code that my own assembler produced for the
 * hardware design: 16 bit instructions, 8 bit data, 32 registers, 16 level
 * call stack, 256 byte RAM with video memory at 0xF0 and input at 0xEE.
 */

const PROGRAM = (
  "3C1B 70F0 7108 3211 3C0E 73FF 2A13 2401 7200 3212 7201 0612 3211 2004 " +
  "78EE 7980 37F8 7A00 075F 1359 2C10 37F8 7A00 075F 1359 2415 4000 74F0 " +
  "7500 7601 77FF 3295 2A97 2424 0696 201F 4000"
).split(" ").map((w) => parseInt(w, 16));

const NAMES = ["NOP", "ADD", "SUB", "ADC", "AND", "OR", "XOR", "LDI", "JMP", "BREQ", "CP", "BRNE", "ST", "LD", "LSR", "CALL", "RET"];
const IO = 0xee;
const hex = (v, n = 2) => v.toString(16).toUpperCase().padStart(n, "0");

function decode(word) {
  if (word >> 12 === 0x7) {
    return { op: "LDI", rd: 16 + ((word >> 8) & 0xf), k: word & 0xff };
  }
  return { op: NAMES[word >> 10] ?? "NOP", rd: (word >> 5) & 0x1f, rr: word & 0x1f, k: word & 0xff };
}

function text(word) {
  const { op, rd, rr, k } = decode(word);
  if (op === "LDI") return `LDI  r${rd}, 0x${hex(k)}`;
  if (["JMP", "BREQ", "BRNE", "CALL"].includes(op)) return `${op.padEnd(4)} 0x${hex(k)}`;
  if (op === "NOP" || op === "RET") return op;
  if (op === "LSR") return `LSR  r${rd}`;
  return `${op.padEnd(4)} r${rd}, r${rr}`;
}

export class Cpu8 {
  constructor() {
    this.reset();
  }

  reset() {
    this.r = new Uint8Array(32);
    this.ram = new Uint8Array(256);
    this.stack = [];
    this.pc = 0;
    this.z = 0;
    this.c = 0;
    this.input = 0;
    this.cycles = 0;
    this.written = -1;
  }

  step() {
    const { op, rd, rr, k } = decode(PROGRAM[this.pc] ?? 0);
    const r = this.r;
    let next = (this.pc + 1) & 0xff;
    this.written = -1;

    const write = (v) => {
      r[rd] = v;
      this.written = rd;
    };
    const flags = (v) => {
      this.z = (v & 0xff) === 0 ? 1 : 0;
      return v & 0xff;
    };
    const arith = (v, carry) => {
      this.c = carry ? 1 : 0;
      return flags(v);
    };

    switch (op) {
      case "ADD": write(arith(r[rd] + r[rr], r[rd] + r[rr] > 255)); break;
      case "ADC": { const s = r[rd] + r[rr] + this.c; write(arith(s, s > 255)); break; }
      case "SUB": write(arith(r[rd] - r[rr], r[rd] >= r[rr])); break;
      case "CP": arith(r[rd] - r[rr], r[rd] >= r[rr]); break;
      case "AND": write(flags(r[rd] & r[rr])); break;
      case "OR": write(flags(r[rd] | r[rr])); break;
      case "XOR": write(flags(r[rd] ^ r[rr])); break;
      case "LSR": this.c = r[rd] & 1; write(flags(r[rd] >> 1)); break;
      case "LDI": write(k); break;
      case "ST": this.ram[r[rd]] = r[rr]; break;
      case "LD": write(r[rr] === IO ? this.input : this.ram[r[rr]]); break;
      case "JMP": next = k; break;
      case "BREQ": if (this.z) next = k; break;
      case "BRNE": if (!this.z) next = k; break;
      case "CALL":
        if (this.stack.length === 16) this.stack.shift();
        this.stack.push(next);
        next = k;
        break;
      case "RET": next = this.stack.pop() ?? 0; break;
    }

    this.pc = next;
    this.cycles++;
  }
}

function mount(root) {
  const cpu = new Cpu8();
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s) => root.querySelector(s);
  const run = $("[data-cpu-run]");
  const speed = $("[data-cpu-speed]");

  const pixels = Array.from({ length: 128 }, () => $("[data-cpu-screen]").appendChild(document.createElement("i")));
  const shown = [16, 17, 18, 19, 24, 25, 26, 31];
  const regs = shown.map((n) => {
    const cell = $("[data-cpu-regs]").appendChild(document.createElement("span"));
    cell.textContent = `r${n}`;
    return cell.appendChild(document.createElement("b"));
  });
  const list = $("[data-cpu-list]");
  const lines = PROGRAM.map((word, i) => {
    const li = list.appendChild(document.createElement("li"));
    for (const part of [hex(i), hex(word, 4), text(word)]) {
      li.appendChild(document.createElement("span")).textContent = part;
    }
    return li;
  });
  let current = lines[0];

  function render() {
    for (let row = 0; row < 16; row++) {
      const byte = cpu.ram[0xf0 + row];
      for (let bit = 0; bit < 8; bit++) {
        pixels[row * 8 + bit].classList.toggle("on", Boolean(byte & (0x80 >> bit)));
      }
    }
    shown.forEach((n, i) => {
      regs[i].textContent = hex(cpu.r[n]);
      regs[i].classList.toggle("hit", cpu.written === n);
    });
    $("[data-cpu-pc]").textContent = hex(cpu.pc);
    $("[data-cpu-z]").textContent = cpu.z;
    $("[data-cpu-c]").textContent = cpu.c;
    $("[data-cpu-sp]").textContent = cpu.stack.length;
    $("[data-cpu-cycles]").textContent = cpu.cycles;
    current.classList.remove("now");
    current = lines[cpu.pc] ?? lines[0];
    current.classList.add("now");
    list.scrollTop = current.offsetTop - list.clientHeight / 2;
  }

  let running = !reduced;
  let visible = false;
  let frame = 0;
  let last = 0;
  let debt = 0;
  let clock = 0;

  function loop(now) {
    frame = 0;
    const dt = Math.min(now - last, 100) / 1000;
    last = now;
    // Slider is logarithmic: 3 to about 1000 instructions per second.
    debt += dt * 3 * 10 ** (Number(speed.value) / 40);
    // The hardware has a slow tick generator on input bit 7.
    clock = (clock + dt) % 0.4;
    cpu.input = clock < 0.2 ? 0x80 : 0;
    for (; debt >= 1; debt--) cpu.step();
    render();
    schedule();
  }

  function schedule() {
    if (running && visible && !frame) frame = requestAnimationFrame(loop);
  }

  function setRunning(value) {
    running = value;
    run.setAttribute("aria-pressed", String(value));
    run.querySelector("[data-label]").textContent = value ? "❚❚" : "▶";
    last = performance.now();
    debt = 0;
    schedule();
  }

  run.addEventListener("click", () => setRunning(!running));
  $("[data-cpu-step]").addEventListener("click", () => {
    setRunning(false);
    // Single stepping: flip the tick on each pass through the wait loop.
    if (cpu.pc === 0x10 || cpu.pc === 0x15) cpu.input = cpu.pc === 0x15 ? 0x80 : 0;
    cpu.step();
    render();
  });
  $("[data-cpu-reset]").addEventListener("click", () => {
    cpu.reset();
    render();
  });

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    last = performance.now();
    schedule();
  }).observe(root);

  render();
  setRunning(running);
}

if (typeof document !== "undefined") {
  document.querySelectorAll("[data-cpu8]").forEach(mount);
}
