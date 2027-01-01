import { describe, expect, it } from "vitest";

import { csvToSql, fileName, freeName, mainFile, programFiles, readCsv, readTests, sameOut, sqlBefore, STARTERS, tooBig, withHidden } from "./studio";
import { tidy } from "./tidy";
import { composePage, linkedFiles, pageOf } from "./web-page";

describe("files of a project", () => {
  it("gives a name its language's ending and refuses what can't be", () => {
    const files = [{ name: "main.c", code: "" }];
    expect(fileName("c", "helper", files)).toBe("helper.c");
    expect(fileName("c", "my list.h", files)).toBe("my-list.h");
    expect(fileName("c", "MAIN.c", files)).toBeNull();
    expect(fileName("c", "MAIN.c", files, "main.c")).toBe("MAIN.c");
    for (const n of ["", "../x", "নাম", ".env", "a/b.c"]) expect(fileName("c", n, files)).toBeNull();
    expect(fileName("web", "input.txt", files)).toBe("input.txt.html");
    expect(freeName("web", [{ name: "page2.html", code: "" }])).toBe("page3.html");
  });
  it("finds where a run starts, in old projects too", () => {
    expect(mainFile("c", [{ name: "a.h", code: "" }, { name: "b.c", code: "" }])).toBe("b.c");
    expect(mainFile("sql", [{ name: "query.sql", code: "" }])).toBe("query.sql");
    expect(mainFile("web", [{ name: "style.css", code: "" }, { name: "about.html", code: "" }, { name: "index.html", code: "" }])).toBe("index.html");
    expect(programFiles("python", [{ name: "main.py", code: "1" }, { name: "input.txt", code: "5" }, { name: "h.py", code: "2" }]).map((f) => f.name)).toEqual(["main.py", "h.py"]);
    expect(programFiles("js", [{ name: "main.js", code: "1" }, { name: "h.js", code: "2" }]).map((f) => f.name)).toEqual(["h.js", "main.js"]);
    expect(sqlBefore([{ name: "a.sql", code: "CREATE TABLE t (x);\n" }, { name: "b.sql", code: " " }, { name: "c.sql", code: "SELECT 1" }], "c.sql")).toBe("CREATE TABLE t (x);");
  });
  it("keeps tests and input out of sight and limits the size", () => {
    const f = withHidden(STARTERS.c, "tests.json", JSON.stringify([{ in: "1", out: "2" }, { in: 3 }]));
    expect(readTests(f)).toEqual([{ in: "1", out: "2" }]);
    expect(readTests([{ name: "tests.json", code: "{" }])).toEqual([]);
    expect(withHidden(f, "tests.json", "")).toEqual(STARTERS.c);
    expect(sameOut("a \r\nb\n\n", "a\nb")).toBe(true);
    expect(sameOut("a b", "ab")).toBe(false);
    expect(tooBig([{ name: "a", code: "ক".repeat(30_000) }])).toBe("file");
    expect(tooBig(Array.from({ length: 5 }, (_, i) => ({ name: `${i}`, code: "x".repeat(60_000) })))).toBe("all");
    expect(tooBig(STARTERS.web)).toBeNull();
  });
});

describe("a table from a CSV", () => {
  it("reads quotation marks, other separators and a Bangla head", () => {
    expect(readCsv('a,"b, c"\n"say ""hi""",2\n')).toEqual([["a", "b, c"], ['say "hi"', "2"]]);
    expect(readCsv("a;b\n1;2")).toEqual([["a", "b"], ["1", "2"]]);
    const r = csvToSql("my class.csv", "\ufeffroll,নাম,order,phone,gpa\n1,দিশা,2,01700,4.5\n2,O'Neil,,01800,5\n")!;
    expect(r.table).toBe("my_class");
    expect(r.sql).toContain('roll INTEGER,\n    "নাম" TEXT,\n    "order" INTEGER,\n    phone TEXT,\n    gpa REAL');
    expect(r.sql).toContain("(2, 'O''Neil', NULL, '01800', 5);");
    expect(csvToSql("x.csv", "a,b\n")).toBeNull();
    expect(csvToSql("x.csv", `n\n${Array.from({ length: 30 }, (_, i) => i).join("\n")}`, 10)).toMatchObject({ rows: 10, left: 20 });
  });
});

describe("tidy", () => {
  it("sets C in by its blocks", () => {
    const messy = '#include <stdio.h>\nint main() {\nint i;\n  for (i = 0; i < 3; i++)\nif (i % 2)\nprintf("}{");\n      else {\nprintf("x"); // {\n }\nswitch (i) {\ncase 1:\nprintf("1");\nbreak;\ndefault:\nprintf("2");\n}\n\n\n\nif (i)\n{\ni = 0;\n}\nreturn 0;\n}';
    expect(tidy(messy, "c")).toBe(
      '#include <stdio.h>\nint main() {\n    int i;\n    for (i = 0; i < 3; i++)\n        if (i % 2)\n            printf("}{");\n    else {\n        printf("x"); // {\n    }\n    switch (i) {\n        case 1:\n            printf("1");\n            break;\n        default:\n            printf("2");\n    }\n\n    if (i)\n    {\n        i = 0;\n    }\n    return 0;\n}\n',
    );
  });
  it("changes nothing the second time, and only spaces the first time", () => {
    const js = "const a = [\n1,\n2,\n];\nfunction f(x) {\nreturn {\na: x,\n};\n}\nconst t = `\n  as is {\n`;\nf(a);\n";
    const once = tidy(js, "javascript");
    expect(once).toBe("const a = [\n    1,\n    2,\n];\nfunction f(x) {\n    return {\n        a: x,\n    };\n}\nconst t = `\n  as is {\n`;\nf(a);\n");
    expect(tidy(once, "javascript")).toBe(once);
  });
  it("sets HTML in by its tags and leaves pre alone", () => {
    const h = "<!DOCTYPE html>\n<html>\n<body>\n<ul>\n<li>এক\n<li>দুই</li>\n</ul>\n<p>a<br>b</p>\n<pre>\n  x\n   y\n</pre>\n<script>\nif (a) {\nb();\n}\n</script>\n</body>\n</html>";
    const once = tidy(h, "html");
    expect(once).toContain("\n        <ul>\n            <li>");
    expect(once).toContain("<pre>\n  x\n   y\n</pre>");
    expect(once).toContain("            if (a) {\n                b();\n            }\n        </script>\n    </body>\n</html>\n");
    expect(tidy(once, "html")).toBe(once);
  });
  it("evens Python's tabs and writes SQL's words in capitals, not texts", () => {
    expect(tidy("if x:\n\tprint('a\tb')  \n", "python")).toBe("if x:\n    print('a\tb')\n");
    expect(tidy("select name from t where a = 'select me' -- from here", "sql")).toBe("SELECT name FROM t WHERE a = 'select me' -- from here\n");
  });
});

describe("a web page", () => {
  const files = [
    { name: "index.html", code: '<html><head><link rel="stylesheet" href="./style.css"></head><body><a href="about.html">x</a><script src="script.js"></script></body></html>' },
    { name: "about.html", code: "<p>hi</p><img src='a.png'>" },
    { name: "style.css", code: "p{color:red}" },
    { name: "script.js", code: 'let s = "</script>";' },
  ];
  it("puts the project's files where they are named, else by itself", () => {
    const a = composePage(files, "index.html", false);
    expect(a.match(/p\{color:red\}/g)).toHaveLength(1);
    expect(a).toContain('let s = "<\\/script>";');
    expect(a).not.toContain("script.js");
    const b = composePage(files, "about.html", false);
    expect(b).toContain("<style>p{color:red}</style>");
    expect(b).toContain("src='data:,'");
  });
  it("links them for use outside, and knows its own pages", () => {
    const out = linkedFiles(files);
    expect(out[0]).toBe(files[0]);
    expect(out[1].code).toContain('<link rel="stylesheet" href="style.css">');
    expect(out[1].code).toContain('<script src="script.js"></script>\n</body>');
    expect(pageOf(files, "about.html#a")).toBe("about.html");
    expect(pageOf(files, "https://example.com")).toBeNull();
    expect(pageOf(files, "%")).toBeNull();
  });
});
