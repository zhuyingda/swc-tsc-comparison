// Original synthetic workload: unique-fields.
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
  l0f0: number = 20;
  l0f1: number = 23;
  l0f2: number = 26;
  l0f3: number = 29;
  l0f4: number = 32;
  l0f5: number = 35;

  hook(v: number): number {
    return v | 0;
  }

  score(v: number): number {
    let result = this.hook((v ^ this.seed ^ this.id) | 0);
    result = Math.imul(result ^ this.l0f0, 33) | 0;
    result = Math.imul(result ^ this.l0f1, 33) | 0;
    result = Math.imul(result ^ this.l0f2, 33) | 0;
    result = Math.imul(result ^ this.l0f3, 33) | 0;
    result = Math.imul(result ^ this.l0f4, 33) | 0;
    result = Math.imul(result ^ this.l0f5, 33) | 0;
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
  l1f0: number = 37;
  l1f1: number = 40;
  l1f2: number = 43;
  l1f3: number = 46;
  l1f4: number = 49;
  l1f5: number = 52;

  score(v: number): number {
    let result = super.score((v + 13) | 0);
    result = Math.imul(result ^ this.l1f0, 33) | 0;
    result = Math.imul(result ^ this.l1f1, 33) | 0;
    result = Math.imul(result ^ this.l1f2, 33) | 0;
    result = Math.imul(result ^ this.l1f3, 33) | 0;
    result = Math.imul(result ^ this.l1f4, 33) | 0;
    result = Math.imul(result ^ this.l1f5, 33) | 0;
    return (result ^ 193) | 0;
  }
}

class Level2 extends Level1 {
  l2f0: number = 54;
  l2f1: number = 57;
  l2f2: number = 60;
  l2f3: number = 63;
  l2f4: number = 66;
  l2f5: number = 69;

  score(v: number): number {
    let result = super.score((v + 26) | 0);
    result = Math.imul(result ^ this.l2f0, 33) | 0;
    result = Math.imul(result ^ this.l2f1, 33) | 0;
    result = Math.imul(result ^ this.l2f2, 33) | 0;
    result = Math.imul(result ^ this.l2f3, 33) | 0;
    result = Math.imul(result ^ this.l2f4, 33) | 0;
    result = Math.imul(result ^ this.l2f5, 33) | 0;
    return (result ^ 386) | 0;
  }
}

class Level3 extends Level2 {
  l3f0: number = 71;
  l3f1: number = 74;
  l3f2: number = 77;
  l3f3: number = 80;
  l3f4: number = 83;
  l3f5: number = 86;

  score(v: number): number {
    let result = super.score((v + 39) | 0);
    result = Math.imul(result ^ this.l3f0, 33) | 0;
    result = Math.imul(result ^ this.l3f1, 33) | 0;
    result = Math.imul(result ^ this.l3f2, 33) | 0;
    result = Math.imul(result ^ this.l3f3, 33) | 0;
    result = Math.imul(result ^ this.l3f4, 33) | 0;
    result = Math.imul(result ^ this.l3f5, 33) | 0;
    return (result ^ 579) | 0;
  }
}

class Level4 extends Level3 {
  l4f0: number = 88;
  l4f1: number = 91;
  l4f2: number = 94;
  l4f3: number = 97;
  l4f4: number = 100;
  l4f5: number = 103;

  score(v: number): number {
    let result = super.score((v + 52) | 0);
    result = Math.imul(result ^ this.l4f0, 33) | 0;
    result = Math.imul(result ^ this.l4f1, 33) | 0;
    result = Math.imul(result ^ this.l4f2, 33) | 0;
    result = Math.imul(result ^ this.l4f3, 33) | 0;
    result = Math.imul(result ^ this.l4f4, 33) | 0;
    result = Math.imul(result ^ this.l4f5, 33) | 0;
    return (result ^ 772) | 0;
  }
}

class Level5 extends Level4 {
  l5f0: number = 105;
  l5f1: number = 108;
  l5f2: number = 111;
  l5f3: number = 114;
  l5f4: number = 117;
  l5f5: number = 120;

  score(v: number): number {
    let result = super.score((v + 65) | 0);
    result = Math.imul(result ^ this.l5f0, 33) | 0;
    result = Math.imul(result ^ this.l5f1, 33) | 0;
    result = Math.imul(result ^ this.l5f2, 33) | 0;
    result = Math.imul(result ^ this.l5f3, 33) | 0;
    result = Math.imul(result ^ this.l5f4, 33) | 0;
    result = Math.imul(result ^ this.l5f5, 33) | 0;
    return (result ^ 965) | 0;
  }
}

class Level6 extends Level5 {
  l6f0: number = 122;
  l6f1: number = 125;
  l6f2: number = 128;
  l6f3: number = 131;
  l6f4: number = 134;
  l6f5: number = 137;

  score(v: number): number {
    let result = super.score((v + 78) | 0);
    result = Math.imul(result ^ this.l6f0, 33) | 0;
    result = Math.imul(result ^ this.l6f1, 33) | 0;
    result = Math.imul(result ^ this.l6f2, 33) | 0;
    result = Math.imul(result ^ this.l6f3, 33) | 0;
    result = Math.imul(result ^ this.l6f4, 33) | 0;
    result = Math.imul(result ^ this.l6f5, 33) | 0;
    return (result ^ 1158) | 0;
  }
}

class Leaf0 extends Level6 {
  l7f0: number = 139;
  l7f1: number = 142;
  l7f2: number = 145;
  l7f3: number = 148;
  l7f4: number = 151;
  l7f5: number = 154;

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
    result = Math.imul(result ^ this.l7f0, 33) | 0;
    result = Math.imul(result ^ this.l7f1, 33) | 0;
    result = Math.imul(result ^ this.l7f2, 33) | 0;
    result = Math.imul(result ^ this.l7f3, 33) | 0;
    result = Math.imul(result ^ this.l7f4, 33) | 0;
    result = Math.imul(result ^ this.l7f5, 33) | 0;
    return (result ^ 1351) | 0;
  }
}

class Leaf1 extends Level6 {
  l7f0: number = 139;
  l7f1: number = 142;
  l7f2: number = 145;
  l7f3: number = 148;
  l7f4: number = 151;
  l7f5: number = 154;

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
    result = Math.imul(result ^ this.l7f0, 33) | 0;
    result = Math.imul(result ^ this.l7f1, 33) | 0;
    result = Math.imul(result ^ this.l7f2, 33) | 0;
    result = Math.imul(result ^ this.l7f3, 33) | 0;
    result = Math.imul(result ^ this.l7f4, 33) | 0;
    result = Math.imul(result ^ this.l7f5, 33) | 0;
    return (result ^ 1351) | 0;
  }
}

class Leaf2 extends Level6 {
  l7f0: number = 139;
  l7f1: number = 142;
  l7f2: number = 145;
  l7f3: number = 148;
  l7f4: number = 151;
  l7f5: number = 154;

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
    result = Math.imul(result ^ this.l7f0, 33) | 0;
    result = Math.imul(result ^ this.l7f1, 33) | 0;
    result = Math.imul(result ^ this.l7f2, 33) | 0;
    result = Math.imul(result ^ this.l7f3, 33) | 0;
    result = Math.imul(result ^ this.l7f4, 33) | 0;
    result = Math.imul(result ^ this.l7f5, 33) | 0;
    return (result ^ 1351) | 0;
  }
}

class Leaf3 extends Level6 {
  l7f0: number = 139;
  l7f1: number = 142;
  l7f2: number = 145;
  l7f3: number = 148;
  l7f4: number = 151;
  l7f5: number = 154;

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
    result = Math.imul(result ^ this.l7f0, 33) | 0;
    result = Math.imul(result ^ this.l7f1, 33) | 0;
    result = Math.imul(result ^ this.l7f2, 33) | 0;
    result = Math.imul(result ^ this.l7f3, 33) | 0;
    result = Math.imul(result ^ this.l7f4, 33) | 0;
    result = Math.imul(result ^ this.l7f5, 33) | 0;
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
