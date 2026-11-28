import { layoutFor } from "../src/theme/breakpoints";
import { formatPeso, formatPts } from "../src/features/points/points-engine";

describe("layout categories", () => {
  it.each([
    [320, "compact"], [359, "compact"], [360, "standard"], [375, "standard"], [390, "standard"],
    [400, "large"], [414, "large"], [430, "large"], [600, "medium"], [768, "medium"], [840, "expanded"], [1024, "expanded"],
  ])("%i pt is %s", (width, category) => {
    expect(layoutFor(width).category).toBe(category);
  });

  it("keeps phone content full width and caps it on wider windows", () => {
    expect(layoutFor(390).contentWidth).toBe(350);
    expect(layoutFor(320).gutter).toBe(16);
    expect(layoutFor(768).contentWidth).toBe(640);
    expect(layoutFor(1024).twoColumn).toBe(true);
    expect(layoutFor(768).twoColumn).toBe(false);
  });

  it("centres virtualised lists at the content width", () => {
    expect(layoutFor(390).listPadding).toBe(20);
    expect(layoutFor(768).listPadding).toBe(64);
  });

  it("moves row details under the title on compact phones and at large text", () => {
    expect(layoutFor(320).stackRowDetails).toBe(true);
    expect(layoutFor(360).stackRowDetails).toBe(true);
    expect(layoutFor(375).stackRowDetails).toBe(false);
    expect(layoutFor(390).stackRowDetails).toBe(false);
    expect(layoutFor(390, 1.2).stackRowDetails).toBe(true);
  });

  it("stacks money figures when three columns would not fit", () => {
    expect(layoutFor(320).stackFigures).toBe(true);
    expect(layoutFor(360).stackFigures).toBe(true);
    expect(layoutFor(390).stackFigures).toBe(false);
    expect(layoutFor(430, 1.4).stackFigures).toBe(true);
  });

  it("uses calendar dots instead of amounts in narrow cells or at large text", () => {
    expect(layoutFor(320).calendarDotsOnly).toBe(true);
    expect(layoutFor(360).calendarDotsOnly).toBe(false);
    expect(layoutFor(390, 1.3).calendarDotsOnly).toBe(true);
  });

  it("chooses trophy columns from width and text size", () => {
    expect(layoutFor(320).trophyColumns).toBe(2);
    expect(layoutFor(430).trophyColumns).toBe(3);
    expect(layoutFor(390, 1.6).trophyColumns).toBe(1);
    expect(layoutFor(1024).trophyColumns).toBe(5);
  });
});

describe("money and points formats used on screen", () => {
  it.each([
    [0, "₱0.00"], [2550, "₱25.50"], [125000, "₱1,250.00"], [9999999, "₱99,999.99"], [-2550, "−₱25.50"],
  ])("peso %i → %s", (minor, text) => {
    expect(formatPeso(minor)).toBe(text);
  });

  it.each([
    [12500, "125 pts"], [1250, "12.50 pts"], [100, "1 pt"], [-123450, "−1,234.50 pts"], [0, "0 pts"],
  ])("points %i → %s", (minor, text) => {
    expect(formatPts(minor)).toBe(text);
  });
});
