xcc, "Standalone C compiler/assembler/linker/libc", https://github.com/tyfkda/xcc (MIT, see LICENSE).

`cc.wasm` (the compiler, run in the browser) and `usr.json` (its headers as text, its two libraries as base64) are the files the
project itself publishes at https://tyfkda.github.io/xcc/wccfiles.zip, taken on 2 January 2027 (commit 1a99081de4d4ecd600a382fd8c2c01c0533f815a), unchanged.
What textbooks use and it does not have (gets, strrev, conio.h …) is ours, in `rt.c`.
