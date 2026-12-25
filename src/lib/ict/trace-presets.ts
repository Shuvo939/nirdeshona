/* Programs for the step-by-step trace lab. */
export const TRACE_PRESETS: Record<string, { label: string; code: string; input?: string }> = {
  "sum-loop": {
    label: "১ থেকে ৫ যোগ",
    code: '#include <stdio.h>\n\nint main() {\n    int i, sum = 0;\n    for (i = 1; i <= 5; i++) {\n        sum = sum + i;\n    }\n    printf("%d\\n", sum);\n    return 0;\n}\n',
  },
  increment: {
    label: "x++ আর ++x",
    code: '#include <stdio.h>\n\nint main() {\n    int x = 5;\n    int y = x++;\n    int z = ++x;\n    printf("%d %d %d\\n", x, y, z);\n    return 0;\n}\n',
  },
  "array-max": {
    label: "অ্যারের বড় মান",
    code: '#include <stdio.h>\n\nint main() {\n    int a[5] = {12, 45, 7, 60, 33};\n    int i, max = a[0];\n    for (i = 1; i < 5; i++) {\n        if (a[i] > max) {\n            max = a[i];\n        }\n    }\n    printf("%d\\n", max);\n    return 0;\n}\n',
  },
  "function-call": {
    label: "ফাংশন ডাকা",
    code: '#include <stdio.h>\n\nint square(int n) {\n    int r = n * n;\n    return r;\n}\n\nint main() {\n    int a = 4;\n    int b = square(a);\n    printf("%d\\n", b);\n    return 0;\n}\n',
  },
  swap: {
    label: "দুটি মান অদলবদল",
    code: '#include <stdio.h>\n\nint main() {\n    int a = 3, b = 8, t;\n    t = a;\n    a = b;\n    b = t;\n    printf("%d %d\\n", a, b);\n    return 0;\n}\n',
  },
};
