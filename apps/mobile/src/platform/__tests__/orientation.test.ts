import { keepsUpright } from "../orientation";

describe("keepsUpright", () => {
  it("keeps phones upright, either way they are held, and lets large windows turn", () => {
    expect(keepsUpright({ width: 411, height: 914 })).toBe(true); // a phone
    expect(keepsUpright({ width: 914, height: 411 })).toBe(true); // a phone held sideways
    expect(keepsUpright({ width: 374, height: 748 })).toBe(true); // a folded Fold, a Flip's cover
    expect(keepsUpright({ width: 673, height: 841 })).toBe(false); // an unfolded Fold
    expect(keepsUpright({ width: 1024, height: 1366 })).toBe(false); // an iPad
  });
});
