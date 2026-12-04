import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import Home from "../../app/page";

describe("página inicial", () => {
  it("mostra o título Mesa10", () => {
    expect(renderToStaticMarkup(Home())).toContain("<h1>Mesa10</h1>");
  });
});
