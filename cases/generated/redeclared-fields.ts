// Original synthetic workload: redeclared-fields.
// Inheritance depth: 8, including the base and each selected leaf.
// Fields per participating level: 6; four equally deep leaf types.
// All instance fields are explicit, writable ordinary data properties.
export interface Row { id: number; kind: number; x: number; y: number; seed: number; }

class Level0 {
  id: number = 0;
  kind: number = 0;
  x: number = 0;
  y: number = 0;
  seed: number = 0;
  f0: number = 20;
  f1: number = 23;
  f2: number = 26;
  f3: number = 29;
  f4: number = 32;
  f5: number = 35;

  hook(v: number): number {
    return v | 0;
  }

  score(v: number): number {
    let result = this.hook((v ^ this.seed ^ this.id) | 0);
    result = Math.imul(result ^ this.f0, 33) | 0;
    result = Math.imul(result ^ this.f1, 33) | 0;
    result = Math.imul(result ^ this.f2, 33) | 0;
    result = Math.imul(result ^ this.f3, 33) | 0;
    result = Math.imul(result ^ this.f4, 33) | 0;
    result = Math.imul(result ^ this.f5, 33) | 0;
    return (result + this.x - this.y) | 0;
  }

  evaluate(rounds: number): number {
    let result = (this.seed ^ this.id) | 0;
    for (let round = 0; round < rounds; round++) {
      result = this.score((result + round + this.x) | 0);
      result = (result ^ Math.imul(this.y + round, 17)) | 0;
    }
    return result;
  }
}

class Level1 extends Level0 {
  f0: number = 37;
  f1: number = 40;
  f2: number = 43;
  f3: number = 46;
  f4: number = 49;
  f5: number = 52;

  score(v: number): number {
    let result = super.score((v + 13) | 0);
    result = Math.imul(result ^ this.f0, 33) | 0;
    result = Math.imul(result ^ this.f1, 33) | 0;
    result = Math.imul(result ^ this.f2, 33) | 0;
    result = Math.imul(result ^ this.f3, 33) | 0;
    result = Math.imul(result ^ this.f4, 33) | 0;
    result = Math.imul(result ^ this.f5, 33) | 0;
    return (result ^ 193) | 0;
  }
}

class Level2 extends Level1 {
  f0: number = 54;
  f1: number = 57;
  f2: number = 60;
  f3: number = 63;
  f4: number = 66;
  f5: number = 69;

  score(v: number): number {
    let result = super.score((v + 26) | 0);
    result = Math.imul(result ^ this.f0, 33) | 0;
    result = Math.imul(result ^ this.f1, 33) | 0;
    result = Math.imul(result ^ this.f2, 33) | 0;
    result = Math.imul(result ^ this.f3, 33) | 0;
    result = Math.imul(result ^ this.f4, 33) | 0;
    result = Math.imul(result ^ this.f5, 33) | 0;
    return (result ^ 386) | 0;
  }
}

class Level3 extends Level2 {
  f0: number = 71;
  f1: number = 74;
  f2: number = 77;
  f3: number = 80;
  f4: number = 83;
  f5: number = 86;

  score(v: number): number {
    let result = super.score((v + 39) | 0);
    result = Math.imul(result ^ this.f0, 33) | 0;
    result = Math.imul(result ^ this.f1, 33) | 0;
    result = Math.imul(result ^ this.f2, 33) | 0;
    result = Math.imul(result ^ this.f3, 33) | 0;
    result = Math.imul(result ^ this.f4, 33) | 0;
    result = Math.imul(result ^ this.f5, 33) | 0;
    return (result ^ 579) | 0;
  }
}

class Level4 extends Level3 {
  f0: number = 88;
  f1: number = 91;
  f2: number = 94;
  f3: number = 97;
  f4: number = 100;
  f5: number = 103;

  score(v: number): number {
    let result = super.score((v + 52) | 0);
    result = Math.imul(result ^ this.f0, 33) | 0;
    result = Math.imul(result ^ this.f1, 33) | 0;
    result = Math.imul(result ^ this.f2, 33) | 0;
    result = Math.imul(result ^ this.f3, 33) | 0;
    result = Math.imul(result ^ this.f4, 33) | 0;
    result = Math.imul(result ^ this.f5, 33) | 0;
    return (result ^ 772) | 0;
  }
}

class Level5 extends Level4 {
  f0: number = 105;
  f1: number = 108;
  f2: number = 111;
  f3: number = 114;
  f4: number = 117;
  f5: number = 120;

  score(v: number): number {
    let result = super.score((v + 65) | 0);
    result = Math.imul(result ^ this.f0, 33) | 0;
    result = Math.imul(result ^ this.f1, 33) | 0;
    result = Math.imul(result ^ this.f2, 33) | 0;
    result = Math.imul(result ^ this.f3, 33) | 0;
    result = Math.imul(result ^ this.f4, 33) | 0;
    result = Math.imul(result ^ this.f5, 33) | 0;
    return (result ^ 965) | 0;
  }
}

class Level6 extends Level5 {
  f0: number = 122;
  f1: number = 125;
  f2: number = 128;
  f3: number = 131;
  f4: number = 134;
  f5: number = 137;

  score(v: number): number {
    let result = super.score((v + 78) | 0);
    result = Math.imul(result ^ this.f0, 33) | 0;
    result = Math.imul(result ^ this.f1, 33) | 0;
    result = Math.imul(result ^ this.f2, 33) | 0;
    result = Math.imul(result ^ this.f3, 33) | 0;
    result = Math.imul(result ^ this.f4, 33) | 0;
    result = Math.imul(result ^ this.f5, 33) | 0;
    return (result ^ 1158) | 0;
  }
}

class Leaf0 extends Level6 {
  f0: number = 139;
  f1: number = 142;
  f2: number = 145;
  f3: number = 148;
  f4: number = 151;
  f5: number = 154;

  constructor(row: Row) {
    super();
    this.id = row.id | 0;
    this.kind = row.kind | 0;
    this.x = row.x | 0;
    this.y = row.y | 0;
    this.seed = row.seed | 0;
  }

  hook(v: number): number {
    return Math.imul(v ^ 97, 3) | 0;
  }

  score(v: number): number {
    let result = super.score((v + 91) | 0);
    result = Math.imul(result ^ this.f0, 33) | 0;
    result = Math.imul(result ^ this.f1, 33) | 0;
    result = Math.imul(result ^ this.f2, 33) | 0;
    result = Math.imul(result ^ this.f3, 33) | 0;
    result = Math.imul(result ^ this.f4, 33) | 0;
    result = Math.imul(result ^ this.f5, 33) | 0;
    return (result ^ 1351) | 0;
  }
}

class Leaf1 extends Level6 {
  f0: number = 139;
  f1: number = 142;
  f2: number = 145;
  f3: number = 148;
  f4: number = 151;
  f5: number = 154;

  constructor(row: Row) {
    super();
    this.id = row.id | 0;
    this.kind = row.kind | 0;
    this.x = row.x | 0;
    this.y = row.y | 0;
    this.seed = row.seed | 0;
  }

  hook(v: number): number {
    return Math.imul(v ^ 194, 5) | 0;
  }

  score(v: number): number {
    let result = super.score((v + 91) | 0);
    result = Math.imul(result ^ this.f0, 33) | 0;
    result = Math.imul(result ^ this.f1, 33) | 0;
    result = Math.imul(result ^ this.f2, 33) | 0;
    result = Math.imul(result ^ this.f3, 33) | 0;
    result = Math.imul(result ^ this.f4, 33) | 0;
    result = Math.imul(result ^ this.f5, 33) | 0;
    return (result ^ 1351) | 0;
  }
}

class Leaf2 extends Level6 {
  f0: number = 139;
  f1: number = 142;
  f2: number = 145;
  f3: number = 148;
  f4: number = 151;
  f5: number = 154;

  constructor(row: Row) {
    super();
    this.id = row.id | 0;
    this.kind = row.kind | 0;
    this.x = row.x | 0;
    this.y = row.y | 0;
    this.seed = row.seed | 0;
  }

  hook(v: number): number {
    return Math.imul(v ^ 291, 7) | 0;
  }

  score(v: number): number {
    let result = super.score((v + 91) | 0);
    result = Math.imul(result ^ this.f0, 33) | 0;
    result = Math.imul(result ^ this.f1, 33) | 0;
    result = Math.imul(result ^ this.f2, 33) | 0;
    result = Math.imul(result ^ this.f3, 33) | 0;
    result = Math.imul(result ^ this.f4, 33) | 0;
    result = Math.imul(result ^ this.f5, 33) | 0;
    return (result ^ 1351) | 0;
  }
}

class Leaf3 extends Level6 {
  f0: number = 139;
  f1: number = 142;
  f2: number = 145;
  f3: number = 148;
  f4: number = 151;
  f5: number = 154;

  constructor(row: Row) {
    super();
    this.id = row.id | 0;
    this.kind = row.kind | 0;
    this.x = row.x | 0;
    this.y = row.y | 0;
    this.seed = row.seed | 0;
  }

  hook(v: number): number {
    return Math.imul(v ^ 388, 9) | 0;
  }

  score(v: number): number {
    let result = super.score((v + 91) | 0);
    result = Math.imul(result ^ this.f0, 33) | 0;
    result = Math.imul(result ^ this.f1, 33) | 0;
    result = Math.imul(result ^ this.f2, 33) | 0;
    result = Math.imul(result ^ this.f3, 33) | 0;
    result = Math.imul(result ^ this.f4, 33) | 0;
    result = Math.imul(result ^ this.f5, 33) | 0;
    return (result ^ 1351) | 0;
  }
}

export function makeOne(row: Row): Level0 {
  switch (row.kind & 3) {
    case 0: return new Leaf0(row);
    case 1: return new Leaf1(row);
    case 2: return new Leaf2(row);
    default: return new Leaf3(row);
  }
}
